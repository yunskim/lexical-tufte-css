import {isIdentifier} from '@lexical-tufte/document';
import {
  $createTufteHeadingNode,
  TufteHeadingNode,
} from '@lexical-tufte/lexical';
import {$isHeadingNode, type HeadingNode} from '@lexical/rich-text';
import {
  $addUpdateTag,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import {useId, useState} from 'react';

import type useModal from '../../hooks/useModal';
import {DocumentHeadingNode} from '../../nodes/DocumentHeadingNode';
import {DialogActions} from '../../ui/Dialog';

function isAnchorHeading(
  node: LexicalNode | null,
): node is DocumentHeadingNode | HeadingNode {
  return node instanceof DocumentHeadingNode
    ? node.getKind() === 'title'
    : $isHeadingNode(node) && ['h2', 'h3'].includes(node.getTag());
}

function anchorId(node: LexicalNode): string | undefined {
  return node instanceof DocumentHeadingNode || node instanceof TufteHeadingNode
    ? node.getId()
    : undefined;
}

export function $selectedAnchorHeading() {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  for (
    let node: LexicalNode | null = selection.anchor.getNode();
    node;
    node = node.getParent()
  ) {
    if (
      isAnchorHeading(node) &&
      (node.is(selection.focus.getNode()) ||
        node.isParentOf(selection.focus.getNode()))
    ) {
      return node;
    }
  }
  return null;
}

export function openHeadingAnchor(
  editor: LexicalEditor,
  showModal: ReturnType<typeof useModal>[1],
) {
  const target = editor.read(() => {
    const heading = $selectedAnchorHeading();
    return heading && {key: heading.getKey(), id: anchorId(heading)};
  });
  if (!target) return;
  showModal('Edit Heading Anchor', close => (
    <HeadingAnchorDialog
      editor={editor}
      headingKey={target.key}
      initial={target.id}
      close={close}
    />
  ));
}

function $isUsedAnchor(
  node: LexicalNode,
  headingKey: NodeKey,
  id: string,
): boolean {
  if (node.getKey() !== headingKey && anchorId(node) === id) return true;
  return (
    $isElementNode(node) &&
    node.getChildren().some(child => $isUsedAnchor(child, headingKey, id))
  );
}

function HeadingAnchorDialog({
  editor,
  headingKey,
  initial,
  close,
}: {
  editor: LexicalEditor;
  headingKey: NodeKey;
  initial?: string;
  close: () => void;
}) {
  const field = useId();
  const [value, setValue] = useState(initial ?? '');
  const [error, setError] = useState('');
  const id = value.trim() || undefined;
  const valid = id === undefined || isIdentifier(id);

  function apply() {
    if (!valid) return;
    editor.update(() => {
      const node = $getNodeByKey(headingKey);
      if (
        !editor.isEditable() ||
        editor.isComposing() ||
        !isAnchorHeading(node) ||
        !node.isAttached() ||
        anchorId(node) !== initial
      ) {
        setError('The heading changed. Select it again in the editor.');
        return;
      }
      if (id && $isUsedAnchor($getRoot(), headingKey, id)) {
        setError('This anchor is already used by another heading.');
        return;
      }
      if (id !== initial) {
        $addUpdateTag(HISTORY_PUSH_TAG);
        if (
          node instanceof DocumentHeadingNode ||
          node instanceof TufteHeadingNode
        ) {
          node.setId(id);
          node.selectEnd();
        } else {
          const replacement = $createTufteHeadingNode(
            node.getTag() === 'h3' ? 'h3' : 'h2',
          );
          replacement.updateFromJSON(node.exportJSON());
          node.replace(replacement.setId(id), true).selectEnd();
        }
      }
      close();
    });
  }

  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        apply();
      }}>
      <label className="Input__wrapper" htmlFor={field}>
        Anchor ID
        <input
          id={field}
          className="Input__input"
          value={value}
          autoFocus
          onChange={event => {
            setValue(event.target.value);
            setError('');
          }}
        />
      </label>
      <p>
        Use letters, digits, hyphens, or underscores. Leave blank to remove the
        anchor.
      </p>
      {error && <p role="alert">{error}</p>}
      <DialogActions>
        <button className="Button__root" type="submit" disabled={!valid}>
          Apply
        </button>
      </DialogActions>
    </form>
  );
}
