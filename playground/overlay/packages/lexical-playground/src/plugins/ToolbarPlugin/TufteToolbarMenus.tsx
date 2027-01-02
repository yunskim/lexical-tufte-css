import {PluginMenus,usePlugins} from '../pluginMenus';
import {useBookSelection} from '../BookSelection';
import {inlineStyles} from '../tufteInlineStyle';
import {ToolbarIcon} from '@lexical-tufte/editor-react';
import {
  $createTufteParagraphNode,
  TufteCodeNode,
  TufteHeadingNode,
  TableLayoutNode,
  type TableLayout,
  TufteParagraphNode,
  FigureNode,
  EmbedNode,
  SET_TUFTE_FIGURE_WIDTH_COMMAND,
} from '@lexical-tufte/lexical';
import {$isHeadingNode} from '@lexical/rich-text';
import {$isListNode} from '@lexical/list';
import {$isTableCellNode} from '@lexical/table';
import {
  $addUpdateTag,
  $getSelection,
  $isNodeSelection,
  $isParagraphNode,
  $isRangeSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';

import {useLayoutEffect, useRef, useState} from 'react';

import {TOGGLE_FIND_REPLACE_COMMAND} from '../FindReplaceExtension';
import {DocumentOutline, ShortcutHelp} from '../TufteWritingTools';
import {actionShortcut, tufteActions as actions, type TufteAction} from '../tufteActions';

import type useModal from '../../hooks/useModal';
import DropDown from '../../ui/DropDown';
import {$selectedAnchorHeading, openHeadingAnchor} from './HeadingAnchorDialog';
import {openCodeLanguage, openTableDimensions} from './LayoutPropertiesDialog';
import {DocumentHeadingNode} from '../../nodes/DocumentHeadingNode';
import {openEditVideo, openTufteInsertDialog} from './TufteInsertDialog';
import TufteBlockMenu, {$canInsertNote, $sectionBlock, insertHeading} from './TufteBlockMenu';
import {TufteMenuGroup} from './TufteMenuGroup';
import {clearFormatting} from './utils';

const textFormats = [
  actions.bold, actions.italic, actions.superscript,
];

const tufteFormats = inlineStyles.map(id => actions[id]);

function $findAtSelection<N extends LexicalNode>(
  matches: (node: LexicalNode) => node is N,
): N | null {
  const selection = $getSelection();
  const selected = $isNodeSelection(selection) ? selection.getNodes() : [];
  let node: LexicalNode | null = $isRangeSelection(selection)
    ? selection.anchor.getNode()
    : selected.length === 1
      ? selected[0]
      : null;
  for (; node; node = node.getParent()) {
    if (matches(node)) return node;
  }
  return null;
}

const isLayoutBlock = (
  node: LexicalNode,
): node is TufteCodeNode | FigureNode | TableLayoutNode =>
  node instanceof TufteCodeNode ||
  node instanceof FigureNode ||
  node instanceof TableLayoutNode;

function $paragraph() {
  const node = $findAtSelection($isParagraphNode);
  return node?.getType() === 'paragraph' || node instanceof TufteParagraphNode
    ? node
    : null;
}

// The stock roving handler only sees direct children, in DOM order.
// The small layout moves the block picker to the second row.
function useToolbarNavigation() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const buttons = () => Array.from(root.querySelectorAll('button'));
    const visible = () => buttons().filter(b => !b.disabled && b.offsetWidth)
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top ||
        a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    const sync = () => {
      const items = visible();
      const current = items.find(b => b === document.activeElement) ??
        items.find(b => b.tabIndex === 0) ?? items[0];
      for (const b of buttons()) b.tabIndex = b === current ? 0 : -1;
    };
    const navigate = (event: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const items = visible();
      if (!items.length) return;
      const current = items.findIndex(b => b === document.activeElement);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
        : (current + (event.key === 'ArrowLeft' ? -1 : 1) + items.length) % items.length;
      event.preventDefault();
      items[next].focus();
    };
    const resize = new ResizeObserver(sync);
    const changes = new MutationObserver(sync);
    resize.observe(root);
    changes.observe(root, {attributes: true, attributeFilter: ['disabled'], subtree: true});
    root.addEventListener('focusin', sync);
    root.addEventListener('keydown', navigate);
    sync();
    return () => {
      resize.disconnect();
      changes.disconnect();
      root.removeEventListener('focusin', sync);
      root.removeEventListener('keydown', navigate);
    };
  }, []);
  return ref;
}

export default function TufteToolbarMenus({
  editor,
  editable,
  formats,
  canUndo,
  canRedo,
  insertLink,
  showModal,
}: {
  editor: LexicalEditor;
  editable: boolean;
  formats: {isBold: boolean; isItalic: boolean; isLink: boolean; isCode: boolean};
  canUndo: boolean;
  canRedo: boolean;
  insertLink: () => void;
  showModal: ReturnType<typeof useModal>[1];
}) {
  const bookLabel=useBookSelection(editor,usePlugins(editor).some(p=>p.bookSelection));
  const controls = useToolbarNavigation();
  const [focused, setFocused] = useState(false);
  const layoutBlock = editor.read('latest', () => $findAtSelection(isLayoutBlock));
  const tableCell = editor.read('latest', () => $findAtSelection($isTableCellNode));
  const video = editor.read('latest', () =>
    $findAtSelection((node): node is EmbedNode => node instanceof EmbedNode),
  );
  const paragraph = editor.read('latest', $paragraph);
  const canEditAnchor = editor.read('latest', () => $selectedAnchorHeading() !== null);
  const inList = editor.read('latest', () => $findAtSelection($isListNode) !== null);

  const {text, range, note, section, blockLabel} = editor.read('latest', () => {
    const selection = $getSelection();
    const heading = $findAtSelection(
      (node): node is DocumentHeadingNode | TufteHeadingNode =>
        node instanceof DocumentHeadingNode || node instanceof TufteHeadingNode,
    );
    const tag = heading instanceof DocumentHeadingNode ? heading.getKind()
      : heading?.getTag() ?? $findAtSelection($isHeadingNode)?.getTag();
    const labels: Record<string, string> = {
      title: 'Document Title', subtitle: 'Subtitle', h2: 'Heading 2', h3: 'Heading 3',
    };
    return {
      text: $isRangeSelection(selection),
      range: $isRangeSelection(selection) && !selection.isCollapsed() &&
        selection.anchor.key === selection.focus.key && !(heading instanceof DocumentHeadingNode),
      note: $canInsertNote(editor),
      section: $sectionBlock() !== null,
      blockLabel: labels[tag ?? ''] ?? (inList ? 'List' : paragraph ? 'Paragraph' : 'Block'),
    };
  });

  function quick(action: TufteAction, enabled: boolean, run: () => void,
    pressed?: boolean, layout = '') {
    const shortcut = actionShortcut(action);
    return (
      <button
        className={'tufte-quick ' + layout}
        type="button"
        title={shortcut ? action.title + ' (' + shortcut.title + ')' : action.title}
        aria-label={action.title}
        aria-keyshortcuts={shortcut?.aria}
        aria-pressed={pressed}
        disabled={!editable || !enabled}
        onMouseDown={event => event.preventDefault()}
        onClick={() => {
          if (editor.isEditable() && !editor.isComposing()) run();
        }}>
        <ToolbarIcon name={action.icon} className="tufte-quick-icon" />
      </button>
    );
  }

  function setParagraphStyle(style?: 'sans') {
    editor.update(() => {
      if (!editor.isEditable() || editor.isComposing()) return;
      const node = $paragraph();
      if (!node) return;
      if (node instanceof TufteParagraphNode) {
        if (node.getTufteClass() === style) return;
        $addUpdateTag(HISTORY_PUSH_TAG);
        node.setTufteClass(style);
      } else if (style) {
        $addUpdateTag(HISTORY_PUSH_TAG);
        const replacement = $createTufteParagraphNode().updateFromJSON(
          node.exportJSON(),
        );
        node.replace(replacement.setTufteClass(style), true);
      }
    });
  }

  function setWidth(width: TableLayout) {
    editor.update(() => {
      if (!editor.isEditable() || editor.isComposing()) return;
      const block = $findAtSelection(isLayoutBlock);
      if (block instanceof TableLayoutNode) {
        if (block.getLayout() !== width) {
          $addUpdateTag(HISTORY_PUSH_TAG);
          block.setLayout(width);
        }
        return;
      }
      if (width === 'scroll') return;
      if (block instanceof FigureNode) {
        editor.dispatchCommand(SET_TUFTE_FIGURE_WIDTH_COMMAND, width);
      } else if (block instanceof TufteCodeNode && block.getWidth() !== width) {
        $addUpdateTag(HISTORY_PUSH_TAG);
        block.setWidth(width);
      }
    });
  }

  return (
    <div className="tufte-controls" ref={controls}>
      {focused && (
        <button className="tufte-focus-exit" type="button" onClick={() => {
          setFocused(false);
          editor.focus();
        }}>Exit Focus Mode</button>
      )}
      {quick(actions.undo, canUndo, () => actions.undo.run(editor))}
      {quick(actions.redo, canRedo, () => actions.redo.run(editor))}
      <DropDown
        disabled={!editable}
        buttonClassName="toolbar-item tufte-block-picker"
        buttonLabel={bookLabel || blockLabel}>
        <TufteMenuGroup
          label="Document"
          items={[
            [actions.title, () => insertHeading(editor, 'title')],
            [actions.subtitle, () => insertHeading(editor, 'subtitle')],
          ]}
        />
        <TufteMenuGroup
          label="Change Block Type"
          items={[
            [actions.paragraph, () => actions.toParagraph.run(editor)],
            [actions.h2, () => actions.toH2.run(editor)],
            [actions.h3, () => actions.toH3.run(editor)],
          ]}
        />
      </DropDown>
      {quick(actions.bold, text, () => actions.bold.run(editor), formats.isBold, 'start')}
      {quick(actions.italic, text, () => actions.italic.run(editor), formats.isItalic)}
      {quick(actions.newthought, range, () => actions.newthought.run(editor), undefined, 'medium')}
      {quick(actions.inlineCode, text, () => actions.inlineCode.run(editor), formats.isCode, 'medium')}
      {quick(actions.link, text, insertLink, formats.isLink)}
      {quick(actions.bulletList, section, () => actions.bulletList.run(editor), undefined, 'wide start')}
      {quick(actions.numberedList, section, () => actions.numberedList.run(editor), undefined, 'wide')}
      {quick(actions.quote, section, () => actions.quote.run(editor), undefined, 'wide')}
      {quick(actions.sidenote, note, () => actions.sidenote.run(editor), undefined, 'start')}
      {quick(actions.marginnote, note, () => actions.marginnote.run(editor))}
      {quick(actions.figure, section, () => openTufteInsertDialog(editor, showModal, 'figure'), undefined, 'wide start')}
      {quick(actions.table, section, () => openTufteInsertDialog(editor, showModal, 'table'), undefined, 'wide')}
      <DropDown
        disabled={!editable}
        buttonClassName="toolbar-item tufte-insert"
        buttonIcon={<span aria-hidden="true">+</span>}
        buttonLabel="Insert">
        <TufteBlockMenu
          editor={editor}
          showModal={showModal}
          insertLink={insertLink}
        />
      </DropDown>
      <DropDown
        disabled={!editable}
        buttonClassName="toolbar-item"
        buttonLabel="More">
        <TufteMenuGroup
          label="Writing Tools"
          items={[
            [actions.contents, () => showModal(actions.contents.title, close =>
              <DocumentOutline editor={editor} close={close} />)],
            [actions.find, () => editor.dispatchCommand(TOGGLE_FIND_REPLACE_COMMAND, undefined)],
            [actions.focus, () => {
              setFocused(true);
              requestAnimationFrame(() => editor.focus());
            }],
            [actions.help, () => showModal(actions.help.title, () => <ShortcutHelp />)],
          ]}
        />
        <TufteMenuGroup
          label="Text Style"
          items={textFormats.map(action => [action, () => action.run(editor)])}
        />
        <TufteMenuGroup
          label="Tufte Styles"
          items={tufteFormats.map(action => [action, () => action.run(editor)])}
        />
        {paragraph && (
          <TufteMenuGroup
            label="Paragraph Style"
            items={[
              [actions.sansParagraph, () => setParagraphStyle('sans')],
              [actions.defaultParagraph, () => setParagraphStyle()],
            ]}
          />
        )}
        {layoutBlock && (
          <TufteMenuGroup
            label="Block Width"
            items={[
              [actions.bodyWidth, () => setWidth('body')],
              [actions.fullWidth, () => setWidth('fullwidth')],
              ...(layoutBlock instanceof TableLayoutNode
                ? ([[actions.scroll, () => setWidth('scroll')]] as const)
                : []),
            ]}
          />
        )}
        {layoutBlock instanceof TufteCodeNode && (
          <TufteMenuGroup
            label="Code Block"
            items={[
              [
                actions.codeLanguage,
                () => openCodeLanguage(editor, showModal, layoutBlock),
              ],
            ]}
          />
        )}
        {tableCell && (
          <TufteMenuGroup
            label="Table"
            items={[
              [
                actions.editTable,
                () => openTableDimensions(editor, showModal, tableCell),
              ],
            ]}
          />
        )}
        {video && (
          <TufteMenuGroup
            label="Video"
            items={[
              [
                actions.editVideo,
                () =>
                  editor.read(() =>
                    openEditVideo(
                      editor,
                      showModal,
                      video.getKey(),
                      video.exportJSON(),
                    ),
                  ),
              ],
            ]}
          />
        )}
        {(canUndo || canRedo) && (
          <TufteMenuGroup
            label="History"
            items={[
              ...(canUndo
                ? ([
                    [
                      actions.undo,
                      () => actions.undo.run(editor),
                    ],
                  ] as const)
                : []),
              ...(canRedo
                ? ([
                    [
                      actions.redo,
                      () => actions.redo.run(editor),
                    ],
                  ] as const)
                : []),
            ]}
          />
        )}
        <TufteMenuGroup
          label="Convert Block"
          items={[
            [
              actions.toParagraph,
              () => actions.toParagraph.run(editor),
            ],
            [
              actions.toH2,
              () => actions.toH2.run(editor),
            ],
            [
              actions.toH3,
              () => actions.toH3.run(editor),
            ],
          ]}
        />
        {inList && (
          <TufteMenuGroup
            label="Convert List"
            items={[
              [
                actions.toBullet,
                () => actions.toBullet.run(editor),
              ],
              [
                actions.toNumbered,
                () => actions.toNumbered.run(editor),
              ],
            ]}
          />
        )}
        <TufteMenuGroup
          label="Heading"
          items={[
            [
              actions.anchor,
              () => openHeadingAnchor(editor, showModal),
              canEditAnchor
                ? undefined
                : 'Select the document title or an H2/H3 heading.',
            ],
          ]}
        />
        <TufteMenuGroup
          label="Clear Formatting"
          items={[
            [actions.clearFormatting, () => clearFormatting(editor)],
            [
              actions.removeStyle,
              () => actions.removeStyle.run(editor),
            ],
          ]}
        />
      </DropDown>
      <PluginMenus editor={editor}/>
    </div>
  );
}
