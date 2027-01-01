import {NODE_SCHEMA} from '@lexical-tufte/document';
import {
  $createTufteSpanNode, $getContainingNote, canonicalBlockType,
  TufteSpanNode, type TufteSpanKind, UNWRAP_TUFTE_SPAN_COMMAND,
} from '@lexical-tufte/lexical';
import {
  $addUpdateTag, $copyNode, $getSelection, $isRangeSelection, $isTextNode,
  HISTORY_PUSH_TAG, type LexicalEditor, type RangeSelection,
} from 'lexical';

export const inlineStyles = ['sans', 'newthought', 'numeral', 'danger'] as const;

// Only split sibling text runs. Never move a link, note or block across a boundary.
export function $styleTarget(selection: RangeSelection) {
  if (selection.isCollapsed() || selection.anchor.type !== 'text' || selection.focus.type !== 'text') return null;
  const text = selection.anchor.getNode();
  const parent = text.getParent();
  if (!parent || $getContainingNote(text) || !selection.getNodes().every(node =>
    $isTextNode(node) && node.isSimpleText() && parent.is(node.getParent()))) return null;
  if (parent instanceof TufteSpanNode) return {parent, kind: parent.getKind()};
  if (!NODE_SCHEMA[canonicalBlockType(parent.getType())]?.children?.includes('tufte-span')) return null;
  return {parent, kind: null};
}

export function styleAction(kind: TufteSpanKind | null, action: import('./tufteActions').TufteAction) {
  return {...action, run(editor: LexicalEditor) {
    editor.update(() => {
      if (!editor.isEditable() || editor.isComposing()) return;
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      if (selection.isCollapsed()) {
        if (!kind) editor.dispatchCommand(UNWRAP_TUFTE_SPAN_COMMAND, undefined);
        return;
      }
      const target = $styleTarget(selection);
      if (!target || target.kind === kind) return;
      const backward = selection.isBackward();
      $addUpdateTag(HISTORY_PUSH_TAG);
      const runs = selection.extract().filter($isTextNode);
      const first = runs[0], last = runs[runs.length - 1];
      if (!first || !last) return;
      const {parent} = target;
      if (parent instanceof TufteSpanNode) {
        const before = first.getPreviousSiblings(), after = last.getNextSiblings();
        if (before.length) parent.insertBefore($copyNode(parent).append(...before));
        if (after.length) parent.insertAfter($copyNode(parent).append(...after));
        if (kind) parent.setKind(kind);
        else {
          for (const run of runs) parent.insertBefore(run);
          parent.remove();
        }
      } else if (kind) {
        const span = $createTufteSpanNode(kind);
        first.insertBefore(span);
        span.append(...runs);
      }
      const end = last.getTextContentSize();
      if (backward) selection.setTextNodeRange(last, end, first, 0);
      else selection.setTextNodeRange(first, 0, last, end);
    });
    return true;
  }};
}
