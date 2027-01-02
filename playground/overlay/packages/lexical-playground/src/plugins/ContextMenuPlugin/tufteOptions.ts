import type {Plugin} from '../pluginMenus';
import {ToolbarIcon} from '@lexical-tufte/editor-react';
import {createElement} from 'react';
import {NODE_SCHEMA} from '@lexical-tufte/document';
import {
  $canConvertTufteNote,
  $canMoveTufteFigureImage,
  MOVE_TUFTE_FIGURE_IMAGE_COMMAND,
  $canOperateTufteBlock,
  $getOperableTufteBlock,
  OPERATE_TUFTE_BLOCK_COMMAND,
  type TufteBlockOperation,
  $canInsertTufteNoteAt,
  $canPreserveTufteBlockPresentation,
  $getContainingNote,
  CHANGE_TUFTE_LIST_INDENT_COMMAND,
  MOVE_TUFTE_DEFINITION_PAIR_COMMAND,
  REMOVE_TUFTE_DEFINITION_PAIR_COMMAND,
  REMOVE_TUFTE_DEFINITION_LIST_COMMAND,
  UNWRAP_TUFTE_LIST_COMMAND,
  canonicalBlockType,
  CaptionNode,
  EmbedNode,
  ImageQuiltNode,
  FigureNode,
  MERGE_TUFTE_NOTE_COMMAND,
  MERGE_TUFTE_SECTION_COMMAND,
  MOVE_TUFTE_EPIGRAPH_ITEM_COMMAND,
  MOVE_TUFTE_NOTE_COMMAND,
  REMOVE_TUFTE_QUOTATION_COMMAND,
  SET_TUFTE_FIGURE_WIDTH_COMMAND,
  SPLIT_TUFTE_NOTE_COMMAND,
  SPLIT_TUFTE_SECTION_COMMAND,
  WRAP_TUFTE_ROOT_COMMAND,
} from '@lexical-tufte/lexical';
import {
  NodeContextMenuGroup,
  NodeContextMenuOption,
} from '@lexical/react/LexicalNodeContextMenuPlugin';
import {
  $addUpdateTag,
  $createNodeSelection,
  $createRangeSelection,
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $isNodeSelection,
  $isElementNode,
  $isTextNode,
  $setSelection,
  getComposedEventTarget,
  getDOMSelection,
  getDOMSelectionRangeAndPoints,
  HISTORY_PUSH_TAG,
  type LexicalCommand,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type RangeSelection,
} from 'lexical';

import {tufteActions as actions, tufteMenus, type TufteAction} from '../tufteActions';
import type useModal from '../../hooks/useModal';
import {openTufteDetail} from '../ToolbarPlugin/TufteDetailDialog';
import {openEditVideo} from '../ToolbarPlugin/TufteInsertDialog';

function contextIcon(name: TufteAction['icon']) {
  return createElement(ToolbarIcon, {name, className: 'tufte-action-icon'});
}

// The keyboard opens the same context menu on the current caret instead of
// resolving a pointer hit. Native mouse contextmenu events use nonnegative detail.
const keyboardMenuDetail = -1;

type ResolveTarget = (node: LexicalNode) => LexicalNode | null;

function $type(node: LexicalNode): string {
  return canonicalBlockType(node.getType());
}

function $ancestor(node: LexicalNode, ...types: string[]): LexicalNode | null {
  for (
    let current: LexicalNode | null = node;
    current;
    current = current.getParent()
  ) {
    if (types.includes($type(current))) return current;
  }
  return null;
}

const $figure: ResolveTarget = node => $ancestor(node, 'tufte-figure');
const $quote: ResolveTarget = node => $ancestor(node, 'quote');
const $section: ResolveTarget = node => $ancestor(node, 'tufte-section');
const $paragraph: ResolveTarget = node => $ancestor(node, 'paragraph');
const $heading: ResolveTarget = node => $ancestor(node, 'heading');
const $listItem: ResolveTarget = node => $ancestor(node, 'listitem');
const $definition: ResolveTarget = node =>
  $ancestor(node, 'tufte-term', 'tufte-definition');
const $clicked: ResolveTarget = node => node;

const $attribution: ResolveTarget = node => {
  const quote = $quote(node);
  return $isElementNode(quote)
    ? (quote
        .getChildren()
        .find(child => $type(child) === 'tufte-attribution') ?? null)
    : null;
};

function $sectionBlock(node: LexicalNode): LexicalNode | null {
  const section = $section(node);
  for (
    let block: LexicalNode | null = node;
    block && !block.is(section);
    block = block.getParent()
  ) {
    if (block.getParent()?.is(section)) return block;
  }
  return null;
}

function $allows(parent: LexicalNode, childType: string): boolean {
  return Boolean(NODE_SCHEMA[$type(parent)]?.children?.includes(childType));
}

export function createTufteContextOptions(
  editor: LexicalEditor,
  showModal: ReturnType<typeof useModal>[1],
  announce: (message: string) => void,
  plugins:readonly Plugin[]=[],
) {
  let clickedKey: NodeKey | null = null;
  let clickedRange: RangeSelection | null = null;
  let multipleBlocks = false;
  let lastTouched: Element | null = null;

  function capture(event: MouseEvent) {
    clickedKey = null;
    clickedRange = null;
    multipleBlocks = false;
    const target = getComposedEventTarget(event);
    if (
      !editor.isEditable() ||
      editor.isComposing() ||
      !(target instanceof Node)
    )
      return;

    editor.read(() => {
      const node = $getNearestNodeFromDOMNode(target);
      if (!node) return;
      clickedKey = node.getKey();
      const selection = $getSelection();
      if ($isRangeSelection(selection) && !selection.isCollapsed()) {
        const anchor = $sectionBlock(selection.anchor.getNode());
        const focus = $sectionBlock(selection.focus.getNode());
        multipleBlocks = Boolean(anchor && focus ? !anchor.is(focus) : anchor || focus);
      } else if ($isNodeSelection(selection)) {
        multipleBlocks = selection.getNodes().length > 1;
      }
      if (multipleBlocks) {
        announce('Block actions are available for one block at a time.');
        return;
      }
      if (event.detail === keyboardMenuDetail) {
        if ($isRangeSelection(selection) && selection.focus.getNode().is(node)) {
          clickedRange = selection.clone();
          const {key, offset, type} = clickedRange.focus;
          clickedRange.anchor.set(key, offset, type);
        }
        return;
      }
      const doc = target.ownerDocument;
      const root = target.getRootNode();
      const caret = doc?.caretPositionFromPoint?.(
        event.clientX,
        event.clientY,
        root instanceof ShadowRoot ? {shadowRoots: [root]} : undefined,
      );
      const fallback = caret
        ? null
        : doc?.caretRangeFromPoint?.(event.clientX, event.clientY);
      const anchor = caret?.offsetNode ?? fallback?.startContainer;
      const offset = caret?.offset ?? fallback?.startOffset;
      if (
        doc &&
        anchor &&
        offset !== undefined &&
        $getNearestNodeFromDOMNode(anchor)?.is(node)
      ) {
        const collapsed = doc.createRange();
        collapsed.setStart(anchor, offset);
        collapsed.collapse(true);
        clickedRange = $createRangeSelection();
        clickedRange.applyDOMRange(collapsed);
      }
    });
  }

  function openAtSelection(preferTouch = false) {
    const root = editor.getRootElement();
    const view = root?.ownerDocument.defaultView;
    if (!root || !view || !editor.isEditable() || editor.isComposing()) return false;

    let target: Element | null = editor.read(() => {
      const selection = $getSelection();
      if (!$isNodeSelection(selection)) return null;
      const [node] = selection.getNodes();
      return node ? editor.getElementByKey(node.getKey()) : null;
    });
    let rect: DOMRect | undefined;
    const selection = getDOMSelection(view);
    if (!target && preferTouch && lastTouched && root.contains(lastTouched)) target = lastTouched;
    if (!target && selection) {
      const {points, range} = getDOMSelectionRangeAndPoints(selection, root);
      const focus = points.focusNode;
      if (!focus || !range || !root.contains(focus)) return false;
      target = focus instanceof Element ? focus : focus.parentElement;
      const caret = range.cloneRange();
      caret.setStart(focus, points.focusOffset);
      caret.collapse(true);
      rect = caret.getBoundingClientRect();
    }
    if (!target) return false;
    if (!rect?.width && !rect?.height) rect = target.getBoundingClientRect();
    return !target.dispatchEvent(new MouseEvent('contextmenu', {
      bubbles: true, cancelable: true, composed: true, detail: keyboardMenuDetail,
      clientX: rect.left,
      clientY: rect.bottom,
    }));
  }

  function register() {
    return editor.registerRootListener(root => {
      if (!root) return;
      const openFromKeyboard = (event: KeyboardEvent) => {
        if (
          (event.key !== 'ContextMenu' && !(event.key === 'F10' && event.shiftKey)) ||
          event.altKey || event.ctrlKey || event.metaKey ||
          event.isComposing || event.keyCode === 229
        ) return;
        if (openAtSelection()) event.preventDefault();
      };
      const rememberTouch = (event: PointerEvent) => {
        const target = getComposedEventTarget(event);
        if (event.pointerType === 'touch' && target instanceof Element) lastTouched = target;
      };
      root.addEventListener('pointerup', rememberTouch, true);
      root.addEventListener('contextmenu', capture, true);
      root.addEventListener('keydown', openFromKeyboard, true);
      return () => {
        clickedKey = null;
        clickedRange = null;
        multipleBlocks = false;
        lastTouched = null;
        root.removeEventListener('pointerup', rememberTouch, true);
        root.removeEventListener('contextmenu', capture, true);
        root.removeEventListener('keydown', openFromKeyboard, true);
      };
    });
  }

  function command<T>(
    presentation: TufteAction,
    action: LexicalCommand<T>,
    payload: T,
    $target: ResolveTarget,
    $canRun?: (scope: LexicalNode, clicked: LexicalNode) => boolean,
    selectionMode?: 'range' | 'node',
  ) {
    return targetAction(presentation, () => editor.dispatchCommand(action, payload),
      $target, $canRun, selectionMode);
  }

  function registered(
    action: TufteAction & {run(editor: LexicalEditor): boolean},
    $target: ResolveTarget,
    $canRun?: (scope: LexicalNode, clicked: LexicalNode) => boolean,
    title?: string,
  ) {
    return targetAction({...action, title: title ?? action.title},
      () => action.run(editor), $target, $canRun);
  }

  function targetAction(
    action: TufteAction,
    run: () => void,
    $target: ResolveTarget,
    $canRun: (scope: LexicalNode, clicked: LexicalNode) => boolean = () => true,
    selectionMode: 'range' | 'node' = 'range',
  ) {
    function $available(node: LexicalNode) {
      const scope = $target(node);
      return scope &&
        editor.isEditable() &&
        !editor.isComposing() &&
        $canRun(scope, node)
        ? scope
        : null;
    }
    return new NodeContextMenuOption(action.title, {
      icon: contextIcon(action.icon),
      $showOn: node => Boolean($available(node)),
      $onSelect: node => {
        const scope = $available(node);
        if (!scope || clickedKey !== node.getKey()) return;
        if (selectionMode === 'node') {
          const selection = $createNodeSelection();
          selection.add(scope.getKey());
          $setSelection(selection);
        } else if (scope.is(node) && clickedRange) {
          const anchor = $getNodeByKey(clickedRange.anchor.key);
          if (!anchor?.is(node)) return;
          const max = $isElementNode(anchor)
            ? anchor.getChildrenSize()
            : anchor.getTextContentSize();
          if (clickedRange.anchor.offset > max) return;
          $setSelection(clickedRange.clone());
        } else if ($isElementNode(scope)) {
          scope.select(0, 0);
        } else {
          scope.selectEnd();
        }
        run();
      },
    });
  }

  function blockOperation(title: string, icon: TufteAction['icon'], operation: TufteBlockOperation) {
    return new NodeContextMenuOption(title, {
      icon: contextIcon(icon),
      $showOn: node => {
        const block = $getOperableTufteBlock(node);
        return !multipleBlocks && !!block && editor.isEditable() && !editor.isComposing() &&
          $canOperateTufteBlock(block, operation);
      },
      $onSelect: node => {
        const block = $getOperableTufteBlock(node);
        if (multipleBlocks || !block || !$canOperateTufteBlock(block, operation)) return;
        const type = $type(block).replace(/^tufte-/, '').replaceAll('-', ' ');
        const section = block.getParent();
        const originalPosition = section?.getChildrenKeys().indexOf(block.getKey());
        editor.dispatchCommand(OPERATE_TUFTE_BLOCK_COMMAND, {key: block.getKey(), operation});
        if (operation === 'delete' || operation === 'duplicate') {
          const selection = $getSelection();
          if (operation === 'delete' && !block.isAttached()) announce(`${type} deleted`);
          if (operation === 'duplicate' && $isNodeSelection(selection) &&
            selection.getNodes()[0]?.is(block.getNextSibling())) announce(`${type} duplicated`);
        } else {
          const position = block.getParent()?.getChildrenKeys().indexOf(block.getKey()) ?? originalPosition ?? 0;
          announce(`${title}: ${type}, block ${position + 1}`);
        }
      },
    });
  }

  function moveFigureImage(title: string, destination: 'margin' | 'body', target: ResolveTarget) {
    return new NodeContextMenuOption(title, {
      icon: contextIcon('figure'),
      $showOn: node => {
        const scope = target(node);
        return !!scope && editor.isEditable() && !editor.isComposing() &&
          $canMoveTufteFigureImage(scope, destination);
      },
      $onSelect: node => {
        const scope = target(node);
        if (scope) editor.dispatchCommand(MOVE_TUFTE_FIGURE_IMAGE_COMMAND, {key: scope.getKey(), destination});
      },
    });
  }

  function noteGroup(title: string, kind: string) {
    const $note: ResolveTarget = node => {
      const note = $getContainingNote(node);
      return note?.getType() === kind ? note : null;
    };
    const alternate = kind === 'tufte-sidenote' ? 'marginnote' : 'sidenote';
    return new NodeContextMenuGroup(title, [
      registered(
        alternate === 'marginnote' ? actions.toMarginnote : actions.toSidenote,
        node => {
          const note = $getContainingNote(node);
          return note?.getType() === kind && $canConvertTufteNote(note, alternate) ? note : null;
        },
      ),
      new NodeContextMenuOption(actions.removeNote.title, {
        icon: contextIcon(actions.removeNote.icon),
        $showOn: node =>
          editor.isEditable() && !editor.isComposing() && !!$note(node),
        $onSelect: node => {
          const note = $note(node);
          if (!note || !editor.isEditable() || editor.isComposing()) return;
          $addUpdateTag(HISTORY_PUSH_TAG);
          note.selectPrevious();
          note.remove();
        },
      }),
      command(
        actions.splitNote,
        SPLIT_TUFTE_NOTE_COMMAND,
        undefined,
        node => ($note(node) ? node : null),
        clicked => {
          const note = $note(clicked);
          const offset = clickedRange?.anchor.offset;
          return (
            $isElementNode(note) &&
            $isTextNode(clicked) &&
            offset !== undefined &&
            !(offset === 0 && clicked.is(note.getFirstDescendant())) &&
            !(
              offset === clicked.getTextContentSize() &&
              clicked.is(note.getLastDescendant())
            )
          );
        },
      ),
      command(
        actions.mergeNote,
        MERGE_TUFTE_NOTE_COMMAND,
        undefined,
        $note,
        note => note.getNextSibling()?.getType() === kind,
      ),
      command(
        actions.moveNoteUp,
        MOVE_TUFTE_NOTE_COMMAND,
        'previous',
        $note,
        note => note.getPreviousSibling() !== null,
      ),
      command(
        actions.moveNoteDown,
        MOVE_TUFTE_NOTE_COMMAND,
        'next',
        $note,
        note => note.getNextSibling() !== null,
      ),
    ]);
  }

  function insertNotes() {
    return (['sidenote', 'marginnote'] as const).map(kind =>
      registered(
        actions[kind],
        node => {
          const offset =
            clickedRange?.anchor.key === node.getKey()
              ? clickedRange.anchor.offset
              : undefined;
          return $canInsertTufteNoteAt(node, kind, offset) ? node : null;
        },
      ),
    );
  }

  function changeBlock($block: ResolveTarget, type: 'paragraph' | 'h2' | 'h3') {
    const nodeType = type === 'paragraph' ? 'paragraph' : 'heading';
    return registered(
      type === 'paragraph' ? actions.toParagraph : type === 'h2' ? actions.toH2 : actions.toH3,
      $block,
      (block, clicked) => {
        const parent = block.getParent();
        return (
          !multipleBlocks &&
          !$getContainingNote(clicked) &&
          parent !== null &&
          $allows(parent, nodeType) &&
          $canPreserveTufteBlockPresentation(block, type) &&
          $isElementNode(block) &&
          block.getChildren().every(child => $allowsType(child, nodeType)) &&
          (type === 'paragraph' ||
            !('getTag' in block) ||
            typeof block.getTag !== 'function' ||
            block.getTag() !== type)
        );
      },
    );
  }

  function $allowsType(child: LexicalNode, parentType: string): boolean {
    return Boolean(NODE_SCHEMA[parentType]?.children?.includes($type(child)));
  }

  const $epigraphItem: ResolveTarget = node => {
    const quote = $quote(node);
    return quote?.getParent()?.getType() === 'tufte-epigraph' ? quote : null;
  };
  return {
    register,
    openAtSelection,
    items: [
      ...plugins.flatMap(plugin=>{
        const actions=plugin.items?.filter(item=>item.context&&!item.disabled);
        if(!actions?.length)return [];
        return [new NodeContextMenuGroup(plugin.label,actions.map(item=>new NodeContextMenuOption(item.label,{
          $showOn:node=>{
            const s=$getSelection();
            return editor.isEditable()&&$isRangeSelection(s)&&!s.isCollapsed()&&s.getTextContent().trim().length>0&&
              (multipleBlocks||!!$sectionBlock(node)?.is($sectionBlock(s.anchor.getNode())));
          },
          $onSelect:()=>{
            const s=$getSelection();
            if($isRangeSelection(s)&&!s.isCollapsed()){
              const range=s.clone();queueMicrotask(()=>item.run(range));
            }
          }
        })))];
      }),
      new NodeContextMenuGroup(tufteMenus.document.title, [
        ...insertNotes(),
        registered(
          actions.listItem,
          $listItem,
        ),
        registered(
          actions.definitionPair,
          $definition,
        ),
        registered(actions.section, $section, undefined, 'Section After'),
        registered(
          actions.attribution,
          $quote,
          quote => {
            const parent = quote.getParent();
            return (
              parent !== null &&
              $allows(parent, 'quote') &&
              !$attribution(quote)
            );
          },
        ),
        registered(actions.epigraphQuote, $epigraphItem, undefined, 'Quote After'),
      ], contextIcon(tufteMenus.document.icon)),
      new NodeContextMenuGroup(tufteMenus.formatting.title, [
        moveFigureImage('Move Image to Margin', 'margin', $figure),
        moveFigureImage('Move Margin Image to Body', 'body', node => $getContainingNote(node)),
        new NodeContextMenuOption(actions.editQuilt.title, {
          icon: contextIcon(actions.editQuilt.icon),
          $showOn: node =>
            node instanceof ImageQuiltNode &&
            node.getParent() instanceof FigureNode &&
            editor.isEditable() &&
            !editor.isComposing(),
          $onSelect: node => {
            if (
              node instanceof ImageQuiltNode &&
              node.getParent() instanceof FigureNode &&
              editor.isEditable() &&
              !editor.isComposing()
            ) {
              openTufteDetail(editor, showModal, 'imagequilt', node);
            }
          },
        }),
        new NodeContextMenuOption(actions.editVideo.title, {
          icon: contextIcon(actions.editVideo.icon),
          $showOn: node =>
            node instanceof EmbedNode &&
            editor.isEditable() &&
            !editor.isComposing(),
          $onSelect: node => {
            if (
              node instanceof EmbedNode &&
              editor.isEditable() &&
              !editor.isComposing()
            ) {
              openEditVideo(
                editor,
                showModal,
                node.getKey(),
                node.exportJSON(),
              );
            }
          },
        }),
        command(
          actions.figureBody,
          SET_TUFTE_FIGURE_WIDTH_COMMAND,
          'body',
          $figure,
          figure => figure instanceof FigureNode,
          'node',
        ),
        command(
          actions.figureFull,
          SET_TUFTE_FIGURE_WIDTH_COMMAND,
          'fullwidth',
          $figure,
          figure => figure instanceof FigureNode,
          'node',
        ),
      ], contextIcon(tufteMenus.formatting.icon)),
      new NodeContextMenuGroup(tufteMenus.editing.title, [
        new NodeContextMenuOption('Remove Figure Caption', {
          icon: contextIcon('trash'),
          $showOn: node => {
            const figure = $figure(node);
            return figure instanceof FigureNode && editor.isEditable() && !editor.isComposing() &&
              figure.getChildren().some(child => child instanceof CaptionNode);
          },
          $onSelect: node => {
            const figure = $figure(node);
            if (!(figure instanceof FigureNode) || !editor.isEditable() || editor.isComposing()) return;
            const caption = figure.getChildren().find(child => child instanceof CaptionNode);
            if (!caption) return;
            $addUpdateTag(HISTORY_PUSH_TAG);
            caption.remove();
            figure.selectEnd();
          },
        }),
        noteGroup('Sidenote', 'tufte-sidenote'),
        noteGroup('Margin Note', 'tufte-marginnote'),
        new NodeContextMenuGroup('Block', [
          blockOperation('Select Block', 'section', 'select'),
          blockOperation('Move Block Up', 'up', 'up'),
          blockOperation('Move Block Down', 'down', 'down'),
          blockOperation('Move to Previous Section', 'up', 'previous-section'),
          blockOperation('Move to Next Section', 'down', 'next-section'),
          blockOperation('Duplicate Block', 'merge', 'duplicate'),
          blockOperation('Delete Block', 'trash', 'delete'),
        ], contextIcon('section')),
        new NodeContextMenuGroup('Paragraph', [
          changeBlock($paragraph, 'h2'),
          changeBlock($paragraph, 'h3'),
        ]),
        new NodeContextMenuGroup('Heading', [
          changeBlock($heading, 'paragraph'),
          changeBlock($heading, 'h2'),
          changeBlock($heading, 'h3'),
        ]),
        new NodeContextMenuGroup('Lists', [
          command(
            actions.indentList,
            CHANGE_TUFTE_LIST_INDENT_COMMAND,
            'indent',
            $listItem,
          ),
          command(
            actions.outdentList,
            CHANGE_TUFTE_LIST_INDENT_COMMAND,
            'outdent',
            $listItem,
          ),
          command(
            actions.unwrapList,
            UNWRAP_TUFTE_LIST_COMMAND,
            undefined,
            $listItem,
          ),
        ]),
        new NodeContextMenuGroup('Definition Lists', [
          command(
            actions.moveDefinitionUp,
            MOVE_TUFTE_DEFINITION_PAIR_COMMAND,
            'up',
            $definition,
          ),
          command(
            actions.moveDefinitionDown,
            MOVE_TUFTE_DEFINITION_PAIR_COMMAND,
            'down',
            $definition,
          ),
          command(
            actions.removeDefinitionPair,
            REMOVE_TUFTE_DEFINITION_PAIR_COMMAND,
            undefined,
            $definition,
          ),
          command(
            actions.removeDefinitionList,
            REMOVE_TUFTE_DEFINITION_LIST_COMMAND,
            undefined,
            $definition,
          ),
        ]),
        new NodeContextMenuGroup('Quotations', [
          command(
            actions.removeAttribution,
            REMOVE_TUFTE_QUOTATION_COMMAND,
            'attribution',
            $attribution,
          ),
          command(
            actions.moveQuoteUp,
            MOVE_TUFTE_EPIGRAPH_ITEM_COMMAND,
            'up',
            $epigraphItem,
            quote => quote.getPreviousSibling()?.getType() === 'quote',
          ),
          command(
            actions.moveQuoteDown,
            MOVE_TUFTE_EPIGRAPH_ITEM_COMMAND,
            'down',
            $epigraphItem,
            quote => quote.getNextSibling()?.getType() === 'quote',
          ),
        ]),
        new NodeContextMenuGroup('Sections', [
          command(
            actions.splitSection,
            SPLIT_TUFTE_SECTION_COMMAND,
            undefined,
            $sectionBlock,
            $isElementNode,
          ),
          command(
            actions.mergeSection,
            MERGE_TUFTE_SECTION_COMMAND,
            undefined,
            $section,
            section => section.getNextSibling()?.getType() === 'tufte-section',
          ),
          command(
            actions.wrapSection,
            WRAP_TUFTE_ROOT_COMMAND,
            undefined,
            $clicked,
            node =>
              !$getContainingNote(node) &&
              $getRoot()
                .getChildren()
                .every(child => $allowsType(child, 'tufte-section')),
          ),
        ]),
      ], contextIcon(tufteMenus.editing.icon)),
    ],
  };
}
