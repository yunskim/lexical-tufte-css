import {OPEN_TUFTE_NOTE_IMAGE_EDITOR_COMMAND} from '@lexical-tufte/editor-react';
import {
  $canConvertTufteNote,
  $canInsertReference,
  OPEN_REFERENCE_COMMAND,
  $canInsertTufteNoteAt,
  $createCaptionNode,
  $createFullwidthNode,
  canonicalBlockType,
  CaptionNode,
  FigureNode,
  $createSectionNode,
  $createTufteCodeNode,
  $createTufteHeadingNode,
  $getContainingNote,
  InlineImageNode,
  ImageQuiltNode,
  SectionNode,
} from '@lexical-tufte/lexical';
import {
  $addUpdateTag,
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isNodeSelection,
  $isParagraphNode,
  $isRangeSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import type {JSX} from 'react';

import {tufteActions as actions} from '../tufteActions';

import type useModal from '../../hooks/useModal';
import {
  $createDocumentHeadingNode,
  DocumentHeadingNode,
  type DocumentHeadingKind,
} from '../../nodes/DocumentHeadingNode';
import {openTufteDetail} from './TufteDetailDialog';
import {TufteMenuGroup} from './TufteMenuGroup';
import {openTufteInsertDialog} from './TufteInsertDialog';

export function $sectionBlock(): LexicalNode | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return null;
  const anchor = selection.anchor.getNode();
  if ($getContainingNote(anchor)) return null;
  for (let node: LexicalNode | null = anchor; node; node = node.getParent()) {
    const parent = node.getParent();
    if (parent instanceof SectionNode && parent.getParent()?.is($getRoot())) {
      return node;
    }
  }
  return null;
}

function $hasImage(node: LexicalNode): boolean {
  return (
    node instanceof InlineImageNode ||
    ($isElementNode(node) && node.getChildren().some($hasImage))
  );
}

export function $canInsertNote(editor: LexicalEditor) {
  const selection = $getSelection();
  return $isRangeSelection(selection) && selection.isCollapsed() &&
    !editor.isComposing() &&
    $canInsertTufteNoteAt(selection.anchor.getNode(), 'sidenote', selection.anchor.offset);
}

export function insertHeading(editor: LexicalEditor, kind: DocumentHeadingKind) {
  editor.update(() => {
    if (!editor.isEditable() || editor.isComposing()) return;
    const root = $getRoot();
    const existing = root
      .getChildren()
      .find(
        node =>
          node instanceof DocumentHeadingNode && node.getKind() === kind,
      );
    if (existing instanceof DocumentHeadingNode) {
      existing.selectEnd();
      return;
    }
    const heading = $createDocumentHeadingNode(kind);
    const first = root.getFirstChild();
    const before =
      kind === 'subtitle' &&
      first instanceof DocumentHeadingNode &&
      first.getKind() === 'title'
        ? first.getNextSibling()
        : first;
    $addUpdateTag(HISTORY_PUSH_TAG);
    if (before) before.insertBefore(heading);
    else root.append(heading);
    heading.selectStart();
  });
}

export default function TufteBlockMenu({
  editor,
  showModal,
  insertLink,
}: {
  editor: LexicalEditor;
  showModal: ReturnType<typeof useModal>[1];
  insertLink: () => void;
}): JSX.Element {
  function insertBlock(create: () => LexicalNode) {
    editor.update(() => {
      if (!editor.isEditable() || editor.isComposing()) return;
      const target = $sectionBlock();
      if (!target) return;
      const block = create();
      $addUpdateTag(HISTORY_PUSH_TAG);
      target.insertAfter(block);
      if ($isElementNode(block)) block.selectStart();
      else block.selectNext();
    });
  }

  function insertSection() {
    if (editor.read(() => $sectionBlock() !== null)) {
      actions.section.run(editor);
      return;
    }
    editor.update(() => {
      if (!editor.isEditable() || editor.isComposing()) return;
      const root = $getRoot();
      const last = root.getLastChild();
      const paragraph =
        $isParagraphNode(last) &&
        last.getTextContentSize() === 0 &&
        last.getType() === 'paragraph'
          ? last
          : $createParagraphNode();
      $addUpdateTag(HISTORY_PUSH_TAG);
      const section = $createSectionNode();
      root.append(section);
      section.append(paragraph);
      paragraph.selectStart();
    });
  }

  function $selectedFigure() {
    const selection = $getSelection();
    const selected = $isNodeSelection(selection) ? selection.getNodes() : [];
    let node: LexicalNode | null = $isRangeSelection(selection)
      ? selection.anchor.getNode()
      : selected.length === 1
        ? selected[0]
        : null;
    if (
      $isRangeSelection(selection) &&
      selection.anchor.type === 'element' &&
      node instanceof SectionNode
    ) {
      const next = node.getChildAtIndex(selection.anchor.offset);
      if (next instanceof FigureNode) return next;
    }
    for (; node; node = node.getParent()) {
      if (node instanceof FigureNode) return node;
    }
    return null;
  }

  function figureCaption() {
    editor.update(() => {
      if (!editor.isEditable() || editor.isComposing()) return;
      const figure = $selectedFigure();
      if (!figure) return;
      const caption = figure
        .getChildren()
        .find(node => node instanceof CaptionNode);
      if (caption instanceof CaptionNode) {
        caption.selectEnd();
        return;
      }
      const created = $createCaptionNode();
      $addUpdateTag(HISTORY_PUSH_TAG);
      figure.append(created);
      created.selectStart();
    });
  }

  function $selectedAncestor(type: string): LexicalNode | null {
    const selection = $getSelection();
    if (!$isRangeSelection(selection) || !selection.isCollapsed()) return null;
    for (
      let node: LexicalNode | null = selection.anchor.getNode();
      node;
      node = node.getParent()
    ) {
      if (canonicalBlockType(node.getType()) === type) return node;
    }
    return null;
  }

  function $selectedNote() {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) {
      const note = $getContainingNote(selection.anchor.getNode());
      return note?.is($getContainingNote(selection.focus.getNode()))
        ? note
        : null;
    }
    const nodes = $isNodeSelection(selection) ? selection.getNodes() : [];
    return nodes.length === 1 ? $getContainingNote(nodes[0]) : null;
  }

  function editNoteImage() {
    editor.update(() => {
      const note = $selectedNote();
      if (!note || !editor.isEditable() || editor.isComposing()) return;
      if ($isNodeSelection($getSelection())) note.selectEnd();
      editor.dispatchCommand(
        OPEN_TUFTE_NOTE_IMAGE_EDITOR_COMMAND,
        editor.getRootElement(),
      );
    });
  }

  const availability = editor.read(() => {
    const block = $sectionBlock();
    const selection = $getSelection();
    const quote = block ? $selectedAncestor('quote') : null;
    const footer = block ? $selectedAncestor('tufte-section-footer') : null;
    const note = $selectedNote();
    const noteConversion = note?.getType() === 'tufte-sidenote' ? 'marginnote' : 'sidenote';
    const quoteInEpigraph = quote?.getParent()?.getType() === 'tufte-epigraph';
    const figure = $selectedFigure();
    const figureImage = figure
      ?.getChildren()
      .find(node => node instanceof InlineImageNode);
    return {
      reference: $canInsertReference(),
      inSection: !!block,
      list: !!block && !!$selectedAncestor('list'),
      definitionList: !!block && !!$selectedAncestor('tufte-definition-list'),
      canAttribute:
        $isElementNode(quote) &&
        !quote
          .getChildren()
          .some(child => child.getType() === 'tufte-attribution'),
      quote,
      quoteInEpigraph,
      canCiteFooter:
        $isElementNode(footer) &&
        !footer.getChildren().some(child => child.getType() === 'tufte-cite'),
      figure,
      figureImage,
      imageQuilt: figure
        ?.getChildren()
        .find(node => node instanceof ImageQuiltNode),
      note,
      canInsertNote: $canInsertNote(editor),
      noteConversion,
      canConvertNote: !!note && !editor.isComposing() && $canConvertTufteNote(note, noteConversion),
      noteHasImage: !!note && $hasImage(note),
      text: $isRangeSelection(selection),
    } as const;
  });
  const sectionHint = availability.inSection
    ? undefined
    : 'Place the cursor in a section.';
  const textHint = availability.text ? undefined : 'Place the cursor in text.';
  return (
    <>
      <TufteMenuGroup
        label="Structure"
        items={[
          [actions.title, () => insertHeading(editor, 'title'), undefined],
          [actions.subtitle, () => insertHeading(editor, 'subtitle'), undefined],
          [actions.section, insertSection],
          [actions.paragraph, () => insertBlock($createParagraphNode), sectionHint],
          [
            actions.h2,
            () => insertBlock(() => $createTufteHeadingNode('h2')),
            sectionHint,
          ],
          [
            actions.h3,
            () => insertBlock(() => $createTufteHeadingNode('h3')),
            sectionHint,
          ],
          [
            actions.divider,
            () => actions.divider.run(editor),
            sectionHint,
          ],
          [
            actions.fullwidth,
            () =>
              insertBlock(() =>
                $createFullwidthNode().append($createParagraphNode()),
              ),
            sectionHint,
          ],
        ]}
      />
      <TufteMenuGroup
        label="Links and Code"
        items={[
          [actions.reference, () => editor.dispatchCommand(OPEN_REFERENCE_COMMAND, undefined),
            availability.reference ? undefined : 'Place the cursor in body text.'],
          [actions.link, insertLink, textHint],
          [actions.inlineCode, () => actions.inlineCode.run(editor), textHint],
          [
            actions.codeBlock,
            () => insertBlock(() => $createTufteCodeNode()),
            sectionHint,
          ],
        ]}
      />
      <TufteMenuGroup
        label="Lists"
        items={[
          [
            actions.bulletList,
            () => actions.bulletList.run(editor),
            sectionHint,
          ],
          [
            actions.numberedList,
            () => actions.numberedList.run(editor),
            sectionHint,
          ],
          [
            actions.definitionList,
            () => actions.definitionList.run(editor),
            sectionHint,
          ],
          [
            actions.listItem,
            () => actions.listItem.run(editor),
            availability.list ? undefined : 'Place the cursor in a list.',
          ],
          [
            actions.definitionPair,
            () => actions.definitionPair.run(editor),
            availability.definitionList
              ? undefined
              : 'Place the cursor in a definition list.',
          ],
        ]}
      />
      <TufteMenuGroup
        label="Quotations"
        items={[
          [
            actions.quote,
            () => actions.quote.run(editor),
            sectionHint,
          ],
          [
            actions.epigraph,
            () => actions.epigraph.run(editor),
            sectionHint,
          ],
          [
            actions.attribution,
            () => actions.attribution.run(editor),
            availability.canAttribute
              ? undefined
              : 'Place the cursor in a quote without an attribution.',
          ],
          [
            actions.sectionFooter,
            () => actions.sectionFooter.run(editor),
            sectionHint,
          ],
          [
            actions.quoteURL,
            () => {
              if (availability.quote)
                openTufteDetail(
                  editor,
                  showModal,
                  'quote-url',
                  availability.quote,
                );
            },
            availability.quote ? undefined : 'Place the cursor in a quote.',
          ],
          [
            actions.sectionCitation,
            () => actions.sectionCitation.run(editor),
            availability.canCiteFooter
              ? undefined
              : 'Place the cursor in a section footer without a citation.',
          ],
          [
            actions.epigraphQuote,
            () => actions.epigraphQuote.run(editor),
            availability.quoteInEpigraph
              ? undefined
              : 'Place the cursor in an epigraph quote.',
          ],
        ]}
      />
      <TufteMenuGroup
        label="Notes"
        items={[
          [
            actions.sidenote,
            () => actions.sidenote.run(editor),
            availability.canInsertNote
              ? undefined
              : 'Place the cursor in supported body or quote text.',
          ],
          [
            actions.marginnote,
            () => actions.marginnote.run(editor),
            availability.canInsertNote
              ? undefined
              : 'Place the cursor in supported body or quote text.',
          ],
          [
            availability.noteConversion === 'marginnote'
              ? actions.toMarginnote
              : actions.toSidenote,
            () => (availability.noteConversion === 'marginnote'
              ? actions.toMarginnote
              : actions.toSidenote).run(editor),
            availability.canConvertNote ? undefined : 'Select a convertible note.',
          ],
          [
            actions.noteImage,
            () => {
              if (availability.note)
                openTufteDetail(
                  editor,
                  showModal,
                  'note-image',
                  availability.note,
                );
            },
            availability.note
              ? undefined
              : 'Place the cursor in a sidenote or margin note.',
          ],
          [
            actions.editNoteImage,
            editNoteImage,
            availability.noteHasImage
              ? undefined
              : 'Place the cursor in a note containing an image.',
          ],
        ]}
      />
      <TufteMenuGroup
        label="Figures"
        items={[
          [
            actions.figure,
            () => openTufteInsertDialog(editor, showModal, 'figure'),
            sectionHint,
          ],
          [
            actions.editFigure,
            () => {
              if (availability.figureImage)
                openTufteDetail(
                  editor,
                  showModal,
                  'figure-image',
                  availability.figureImage,
                );
            },
            availability.figureImage
              ? undefined
              : 'Select a figure containing an image.',
          ],
          [
            actions.caption,
            figureCaption,
            availability.figure ? undefined : 'Select a figure.',
          ],
          [
            actions.quilt,
            () => openTufteInsertDialog(editor, showModal, 'imagequilt'),
            sectionHint,
          ],
          [
            actions.editQuilt,
            () => {
              if (availability.imageQuilt)
                openTufteDetail(
                  editor,
                  showModal,
                  'imagequilt',
                  availability.imageQuilt,
                );
            },
            availability.imageQuilt
              ? undefined
              : 'Select an ImageQuilt figure.',
          ],
          [
            actions.figureNote,
            () => {
              if (availability.figure)
                openTufteDetail(
                  editor,
                  showModal,
                  'figure-note',
                  availability.figure,
                );
            },
            availability.figure ? undefined : 'Select a figure.',
          ],
        ]}
      />
      <TufteMenuGroup
        label="Tables"
        items={[
          [
            actions.table,
            () => openTufteInsertDialog(editor, showModal, 'table'),
            sectionHint,
          ],
          [
            actions.headerTable,
            () => openTufteInsertDialog(editor, showModal, 'table', true),
            sectionHint,
          ],
        ]}
      />
      <TufteMenuGroup
        label="Video"
        items={[
          [
            actions.video,
            () => openTufteInsertDialog(editor, showModal, 'video'),
            sectionHint,
          ],
        ]}
      />
    </>
  );
}
