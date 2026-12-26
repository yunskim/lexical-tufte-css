import {ToolbarIcon} from '@lexical-tufte/editor-react';
import {
  $createTufteParagraphNode,
  TufteCodeNode,
  TableLayoutNode,
  type TableLayout,
  TufteParagraphNode,
  FigureNode,
  EmbedNode,
  SET_TUFTE_FIGURE_WIDTH_COMMAND,
} from '@lexical-tufte/lexical';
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

import {tufteActions as actions, tufteMenus} from '../tufteActions';

import type useModal from '../../hooks/useModal';
import DropDown from '../../ui/DropDown';
import {$selectedAnchorHeading, openHeadingAnchor} from './HeadingAnchorDialog';
import {openCodeLanguage, openTableDimensions} from './LayoutPropertiesDialog';
import {openEditVideo} from './TufteInsertDialog';
import TufteBlockMenu from './TufteBlockMenu';
import {TufteMenuGroup} from './TufteMenuGroup';
import {clearFormatting} from './utils';

const textFormats = [
  actions.bold, actions.italic, actions.underline, actions.strikethrough,
  actions.superscript, actions.subscript, actions.highlight,
];

const tufteFormats = [actions.sans, actions.newthought, actions.numeral, actions.danger];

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

export default function TufteToolbarMenus({
  editor,
  editable,
  canUndo,
  canRedo,
  insertLink,
  showModal,
}: {
  editor: LexicalEditor;
  editable: boolean;
  canUndo: boolean;
  canRedo: boolean;
  insertLink: () => void;
  showModal: ReturnType<typeof useModal>[1];
}) {
  const layoutBlock = editor.read('latest', () => $findAtSelection(isLayoutBlock));
  const tableCell = editor.read('latest', () => $findAtSelection($isTableCellNode));
  const video = editor.read('latest', () =>
    $findAtSelection((node): node is EmbedNode => node instanceof EmbedNode),
  );
  const paragraph = editor.read('latest', $paragraph);
  const canEditAnchor = editor.read('latest', () => $selectedAnchorHeading() !== null);
  const inList = editor.read('latest', () => $findAtSelection($isListNode) !== null);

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
    <>
      <DropDown
        disabled={!editable}
        buttonClassName="toolbar-item"
        buttonIcon={<ToolbarIcon name={tufteMenus.document.icon} className="tufte-action-icon" />}
        buttonLabel={tufteMenus.document.title}>
        <TufteBlockMenu
          editor={editor}
          showModal={showModal}
          insertLink={insertLink}
        />
      </DropDown>
      <DropDown
        disabled={!editable}
        buttonClassName="toolbar-item"
        buttonIcon={<ToolbarIcon name={tufteMenus.formatting.icon} className="tufte-action-icon" />}
        buttonLabel={tufteMenus.formatting.title}>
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
      </DropDown>
      <DropDown
        disabled={!editable}
        buttonClassName="toolbar-item"
        buttonIcon={<ToolbarIcon name={tufteMenus.editing.icon} className="tufte-action-icon" />}
        buttonLabel={tufteMenus.editing.title}>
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
    </>
  );
}
