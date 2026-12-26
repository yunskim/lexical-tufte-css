import {NODE_SCHEMA, type Diagnostic} from '@lexical-tufte/document';
import {
  $addUpdateTag,
  $copyNode,
  $createNodeSelection,
  $createParagraphNode,
  $getNodeByKey,
  $isElementNode,
  $setSelection,
  COMMAND_PRIORITY_EDITOR,
  createCommand,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import {canonicalBlockType} from './blockSerialization.js';
import {$reidentifyPastedNotes} from './clipboardNotes.js';
import {SectionNode} from './LayoutNodes.js';
import {$getContainingNote} from './noteOperations.js';
import {$reidentifyPastedHeadingAnchors} from './clipboardAnchors.js';

export type TufteBlockOperation =
  | 'select'
  | 'up'
  | 'down'
  | 'previous-section'
  | 'next-section'
  | 'duplicate'
  | 'delete';
export const OPERATE_TUFTE_BLOCK_COMMAND = createCommand<{
  key: NodeKey;
  operation: TufteBlockOperation;
}>('OPERATE_TUFTE_BLOCK');

export function $getOperableTufteBlock(node: LexicalNode): LexicalNode | null {
  if ($getContainingNote(node)) return null;
  for (
    let current: LexicalNode | null = node;
    current;
    current = current.getParent()
  ) {
    const parent = current.getParent();
    if (
      parent instanceof SectionNode &&
      parent.getParent()?.getType() === 'root' &&
      NODE_SCHEMA['tufte-section']?.children?.includes(
        canonicalBlockType(current.getType()),
      )
    )
      return current;
  }
  return null;
}

export function $canOperateTufteBlock(
  block: LexicalNode,
  operation: TufteBlockOperation,
): boolean {
  const section = block.getParent();
  if (
    !(section instanceof SectionNode) ||
    !$getOperableTufteBlock(block)?.is(block)
  )
    return false;
  switch (operation) {
    case 'up':
      return block.getPreviousSibling() !== null;
    case 'down':
      return block.getNextSibling() !== null;
    case 'previous-section':
      return section.getPreviousSibling() instanceof SectionNode;
    case 'next-section':
      return section.getNextSibling() instanceof SectionNode;
    case 'select':
    case 'duplicate':
    case 'delete':
      return true;
    default:
      return false;
  }
}

function $duplicate(block: LexicalNode): LexicalNode {
  function $clone(node: LexicalNode): LexicalNode {
    const copy = $copyNode(node);
    if ($isElementNode(copy) && $isElementNode(node))
      copy.append(...node.getChildren().map($clone));
    return copy;
  }
  const copy = $clone(block);
  $reidentifyPastedNotes([copy], new Set(), () => crypto.randomUUID());
  $reidentifyPastedHeadingAnchors([copy]);
  return copy;
}

function $selectBlock(block: LexicalNode) {
  const selection = $createNodeSelection();
  selection.add(block.getKey());
  $setSelection(selection);
}

export function registerBlockOperations(
  editor: LexicalEditor,
  onDiagnostic?: (diagnostic: Diagnostic) => void,
) {
  return editor.registerCommand(
    OPERATE_TUFTE_BLOCK_COMMAND,
    ({key, operation}) => {
      const block = $getNodeByKey(key),
        section = block?.getParent();
      const reject = (message: string) => {
        onDiagnostic?.({
          code: 'INVALID_BLOCK_OPERATION',
          path: '$.selection',
          message,
        });
        return true;
      };
      if (
        !editor.isEditable() ||
        editor.isComposing() ||
        !block ||
        !(section instanceof SectionNode) ||
        !$canOperateTufteBlock(block, operation)
      )
        return reject('해당 위치에서는 이 블록을 조작할 수 없습니다.');
      if (operation === 'select') {
        $selectBlock(block);
        return true;
      }
      let duplicate: LexicalNode | undefined;
      if (operation === 'duplicate') {
        try {
          duplicate = $duplicate(block);
        } catch {
          return reject('블록의 참조를 보존하며 복제할 수 없습니다.');
        }
      }
      $addUpdateTag(HISTORY_PUSH_TAG);
      switch (operation) {
        case 'up':
          block.getPreviousSibling()!.insertBefore(block);
          break;
        case 'down':
          block.getNextSibling()!.insertAfter(block);
          break;
        case 'previous-section':
          (section.getPreviousSibling() as SectionNode).append(block);
          break;
        case 'next-section': {
          const next = section.getNextSibling() as SectionNode;
          const first = next.getFirstChild();
          if (first) first.insertBefore(block);
          else next.append(block);
          break;
        }
        case 'duplicate':
          block.insertAfter(duplicate!);
          break;
        case 'delete': {
          const next = block.getNextSibling() ?? block.getPreviousSibling();
          block.remove();
          if (next) $selectBlock(next);
          else {
            const placeholder = $createParagraphNode();
            section.append(placeholder);
            placeholder.selectStart();
          }
          return true;
        }
      }
      if (section.isEmpty()) section.append($createParagraphNode());
      $selectBlock(duplicate ?? block);
      return true;
    },
    COMMAND_PRIORITY_EDITOR,
  );
}
