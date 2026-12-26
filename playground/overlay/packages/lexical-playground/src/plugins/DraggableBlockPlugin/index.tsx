/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

import './index.css';

import {ToolbarIcon} from '@lexical-tufte/editor-react';
import {NODE_SCHEMA} from '@lexical-tufte/document';
import {
  $createDefinitionDescriptionNode,
  $createDefinitionListNode,
  $createDefinitionTermNode,
  $createEpigraphNode,
  $createSectionNode,
  $createTufteCodeNode,
  $createTufteHeadingNode,
  canonicalBlockType,
  $getContainingNote,
} from '@lexical-tufte/lexical';
import {$createHorizontalRuleNode} from '@lexical/extension';
import {$createListItemNode, $createListNode} from '@lexical/list';
import {useLexicalComposerContext} from '@lexical/react/LexicalComposerContext';
import {DraggableBlockPlugin_EXPERIMENTAL} from '@lexical/react/LexicalDraggableBlockPlugin';
import {$createQuoteNode} from '@lexical/rich-text';
import {
  $addUpdateTag,
  $createParagraphNode,
  $createTextNode,
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isNodeSelection,
  $isParagraphNode,
  $isRangeSelection,
  $isTextNode,
  getComposedEventTarget,
  HISTORY_PUSH_TAG,
  type LexicalNode,
  type NodeKey,
  registerEventListener,
} from 'lexical';
import {
  type JSX,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as ReactDOM from 'react-dom';
import {Fragment} from 'react';

import {tufteActions as actions, type TufteAction} from '../tufteActions';
import {openTufteInsertDialog} from '../ToolbarPlugin/TufteInsertDialog';
import {headingPreviewStyle} from '../ToolbarPlugin/TufteMenuGroup';
import useModal from '../../hooks/useModal';
import {$createDocumentHeadingNode} from '../../nodes/DocumentHeadingNode';
import {
  ComponentPickerMenuItem,
  ComponentPickerOption,
  getBaseOptions,
  getDynamicOptions,
} from '../ComponentPickerPlugin';

const DRAGGABLE_BLOCK_MENU_CLASSNAME = 'draggable-block-menu';

function $canMoveTufteBlock(source: LexicalNode, target: LexicalNode, explicit: boolean) {
  const from = source.getParent();
  const to = target.getParent();
  if (!from || !to) return false;
  if (from.is($getRoot())) {
    return from.is(to) && source.getType() === 'tufte-section' &&
      target.getType() === 'tufte-section';
  }
  if (from.getType() !== 'tufte-section' || to.getType() !== 'tufte-section' ||
    !from.getParent()?.is($getRoot()) || !to.getParent()?.is($getRoot())) return false;
  return Boolean(
    NODE_SCHEMA['tufte-section'].children?.includes(canonicalBlockType(source.getType())) &&
    (from.is(to) || (explicit && from.getChildrenSize() > 1))
  );
}

type PickerState = {
  insertBefore: boolean;
  scope: {type: string; parentKey: NodeKey} | null;
  targetNodeKey: NodeKey;
  slash?: {key: NodeKey; offset: number; text: string};
};

const legacyCheckList = {
  type: 'list',
  group: 'Lists',
  title: 'Check List',
  icon: 'list' as const,
  create: () => $createListNode('check').append($createListItemNode()),
};

const scopedBlocks: (TufteAction & {
  type: string;
  group: string;
  create?: () => LexicalNode;
  dialog?: 'figure' | 'imagequilt' | 'table' | 'video';
})[] = [
  {
    type: 'document-heading',
    group: 'Structure',
    ...actions.title,
    create: () => $createDocumentHeadingNode('title'),
  },
  {
    type: 'document-heading',
    group: 'Structure',
    ...actions.subtitle,
    create: () => $createDocumentHeadingNode('subtitle'),
  },
  {
    type: 'paragraph',
    group: 'Structure',
    ...actions.paragraph,
    create: $createParagraphNode,
  },
  {
    type: 'heading',
    group: 'Structure',
    ...actions.h2,
    create: () => $createTufteHeadingNode('h2'),
  },
  {
    type: 'heading',
    group: 'Structure',
    ...actions.h3,
    create: () => $createTufteHeadingNode('h3'),
  },
  {
    type: 'horizontalrule',
    group: 'Structure',
    ...actions.divider,
    create: $createHorizontalRuleNode,
  },
  {
    type: 'tufte-section',
    group: 'Structure',
    ...actions.section,
    create: () => $createSectionNode().append($createParagraphNode()),
  },
  {
    type: 'list',
    group: 'Lists',
    ...actions.bulletList,
    create: () => $createListNode('bullet').append($createListItemNode()),
  },
  {
    type: 'list',
    group: 'Lists',
    ...actions.numberedList,
    create: () => $createListNode('number').append($createListItemNode()),
  },
  legacyCheckList,
  {
    type: 'tufte-definition-list',
    group: 'Lists',
    ...actions.definitionList,
    create: () => $createDefinitionListNode().append(
      $createDefinitionTermNode().append($createTextNode('Term')),
      $createDefinitionDescriptionNode().append($createParagraphNode()),
    ),
  },
  {
    type: 'listitem',
    group: 'Lists',
    ...actions.listItem,
    create: () => $createListItemNode(),
  },
  {
    type: 'quote',
    group: 'Quotations',
    ...actions.quote,
    create: () => $createQuoteNode().append($createParagraphNode()),
  },
  {
    type: 'tufte-epigraph',
    group: 'Quotations',
    ...actions.epigraph,
    create: () =>
      $createEpigraphNode().append(
        $createQuoteNode().append($createParagraphNode()),
      ),
  },
  {type: 'tufte-figure', group: 'Figures', ...actions.figure, dialog: 'figure'},
  {type: 'tufte-figure', group: 'Figures', ...actions.quilt, dialog: 'imagequilt'},
  {type: 'tufte-table-layout', group: 'Tables', ...actions.table, dialog: 'table'},
  {type: 'tufte-embed', group: 'Video', ...actions.video, dialog: 'video'},
  {
    type: 'tufte-code',
    group: 'Links and Code',
    ...actions.codeBlock,
    create: () => $createTufteCodeNode(),
  },
];

function $consumeSlash(state: PickerState, target: LexicalNode): boolean {
  const slash = state.slash;
  if (!slash) return true;
  const marker = $getNodeByKey(slash.key);
  if (!$isTextNode(marker) || !marker.getParent()?.is(target) ||
      marker.getTextContent() !== slash.text) return false;
  marker.spliceText(slash.offset, 1, '');
  return true;
}

function $getScope(node: LexicalNode): PickerState['scope'] {
  const parent = node.getParent();
  if (!parent) return null;
  const parentType = canonicalBlockType(parent.getType());
  const nodeType = canonicalBlockType(node.getType());
  const eligible =
    ['tufte-section', 'tufte-fullwidth'].includes(parentType) ||
    (parentType === 'root' &&
      ['tufte-section', 'document-heading'].includes(nodeType)) ||
    (parentType === 'tufte-epigraph' && nodeType === 'quote') ||
    (['quote', 'tablecell', 'tufte-definition'].includes(parentType) &&
      nodeType === 'paragraph') ||
    (parentType === 'list' && nodeType === 'listitem');
  return eligible ? {type: parentType, parentKey: parent.getKey()} : null;
}

function isOnMenu(element: HTMLElement): boolean {
  return !!element.closest(`.${DRAGGABLE_BLOCK_MENU_CLASSNAME}`);
}

export default function DraggableBlockPlugin({
  anchorElem = document.body,
  tufteMode = false,
  touchActions,
}: {
  anchorElem?: HTMLElement;
  tufteMode?: boolean;
  touchActions?: HTMLElement | null;
}): JSX.Element {
  const [editor] = useLexicalComposerContext();
  const [dragNotice, setDragNotice] = useState('');
  const clearDragNotice = useCallback(() => setDragNotice(''), []);
  const rejectDrop = useCallback(() => setDragNotice(
    'This block cannot move here. Hold Alt to move between sections that can accept the block, or use Block Actions.'
  ), []);
  const [modal, showModal] = useModal();
  const menuRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const targetLineRef = useRef<HTMLDivElement>(null);
  const touchedBlock = useRef<HTMLElement | null>(null);
  const [draggableElement, setDraggableElement] = useState<HTMLElement | null>(
    null,
  );
  const [pickerState, setPickerState] = useState<PickerState | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [queryString, setQueryString] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [pickerPosition, setPickerPosition] = useState<{
    left: number;
    top: number;
  } | null>(null);

  const options = useMemo(() => {
    const scope = pickerState?.scope;
    const baseOptions = scope
      ? scopedBlocks
          .filter(
            block =>
              (!block.dialog || (tufteMode && scope.type === 'tufte-section')) &&
              (!tufteMode || block !== legacyCheckList) &&
              (NODE_SCHEMA[scope.type]?.children?.includes(block.type) ||
                (scope.type === 'root' && block.type === 'document-heading')),
          )
          .map(
            block =>
              new ComponentPickerOption(block.title, {
                icon: (
                  <span
                    className="icon tufte-action-icon"
                    title={block.title}
                    data-tufte-heading-preview={tufteMode ? block.preview : undefined}>
                    <ToolbarIcon name={block.icon} />
                  </span>
                ),
                onSelect: () => {
                  if (block.dialog) {
                    openTufteInsertDialog(editor, showModal, block.dialog, false, {
                      blockKey: pickerState.targetNodeKey,
                      insertBefore: pickerState.insertBefore,
                      $prepare: target => target.getParent()?.getKey() === scope.parentKey &&
                        $consumeSlash(pickerState, target),
                    });
                    return;
                  }
                  const create = block.create;
                  if (!create) return;
                  editor.update(() => {
                    const target = $getNodeByKey(pickerState.targetNodeKey);
                    if (
                      !target?.isAttached() ||
                      target.getParent()?.getKey() !== scope.parentKey ||
                      !editor.isEditable() ||
                      editor.isComposing() ||
                      !$consumeSlash(pickerState, target)
                    ) return;
                    const inserted = create();
                    $addUpdateTag(HISTORY_PUSH_TAG);
                    if (pickerState.insertBefore) target.insertBefore(inserted);
                    else target.insertAfter(inserted);
                    if ($isElementNode(inserted)) inserted.selectStart();
                    else inserted.selectNext();
                  });
                },
              }),
          )
      : tufteMode
        ? []
        : getBaseOptions(editor, showModal);
    const query = queryString.toLowerCase();
    return [
      ...(scope || tufteMode ? [] : getDynamicOptions(editor, queryString)),
      ...baseOptions.filter(
        option =>
          option.title.toLowerCase().includes(query) ||
          option.keywords.some(keyword =>
            keyword.toLowerCase().includes(query),
          ),
      ),
    ];
  }, [editor, pickerState, queryString, showModal, tufteMode]);

  const getNestedBlock = useCallback(
    (target: HTMLElement, event: MouseEvent) =>
      editor.read('latest', () => {
        function blockAtY(keys: NodeKey[]): HTMLElement | null {
          for (const key of keys) {
            const element = editor.getElementByKey(key);
            if (!element) continue;
            const {top, bottom} = element.getBoundingClientRect();
            if (event.clientY >= top && event.clientY < bottom) return element;
          }
          return null;
        }
        for (
          let node = $getNearestNodeFromDOMNode(target);
          node;
          node = node.getParent()
        ) {
          if (!$getScope(node)) continue;
          if ($isElementNode(node) && node.getType() === 'tufte-section') {
            return (
              blockAtY(node.getChildrenKeys()) ??
              editor.getElementByKey(node.getKey())
            );
          }
          return editor.getElementByKey(node.getKey());
        }
        if (editor.getRootElement()?.contains(target)) {
          const sectionDOM = blockAtY($getRoot().getChildrenKeys());
          const section = sectionDOM && $getNearestNodeFromDOMNode(sectionDOM);
          if (
            $isElementNode(section) &&
            section.getType() === 'tufte-section'
          ) {
            return blockAtY(section.getChildrenKeys()) ?? sectionDOM;
          }
        }
        return null;
      }),
    [editor],
  );

  useEffect(() => {
    if (isPickerOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isPickerOpen]);

  useEffect(() => {
    if (!isPickerOpen || !options.length) {
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHighlightedIndex(current =>
      Math.min(current, Math.max(options.length - 1, 0)),
    );
  }, [isPickerOpen, options.length]);

  useEffect(() => {
    if (!isPickerOpen) {
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      const target = getComposedEventTarget(event) as Node | null;
      if (
        (pickerRef.current && pickerRef.current.contains(target)) ||
        (menuRef.current && menuRef.current.contains(target))
      ) {
        return;
      }
      setIsPickerOpen(false);
      setPickerState(null);
    };
    return registerEventListener(
      anchorElem.ownerDocument,
      'mousedown',
      handleClickOutside,
    );
  }, [isPickerOpen, anchorElem]);

  const selectOption = useCallback(
    (option: ComponentPickerOption) => {
      if (!pickerState) {
        setIsPickerOpen(false);
        return;
      }
      setIsPickerOpen(false);
      if (pickerState.scope) {
        option.onSelect(queryString);
        return;
      }
      editor.update(() => {
        const node = $getNodeByKey(pickerState.targetNodeKey);
        if (!node) {
          return;
        }
        const placeholder = $createParagraphNode();
        const textNode = $createTextNode('');
        placeholder.append(textNode);
        if (pickerState.insertBefore) {
          node.insertBefore(placeholder);
        } else {
          node.insertAfter(placeholder);
        }
        textNode.select();
        option.onSelect(queryString);
        const latestPlaceholder = placeholder.getLatest();
        if ($isParagraphNode(latestPlaceholder)) {
          const onlyChild = latestPlaceholder.getFirstChild();
          if (
            $isTextNode(onlyChild) &&
            onlyChild.getTextContent().length === 0 &&
            latestPlaceholder.getChildrenSize() === 1
          ) {
            latestPlaceholder.remove();
          }
        }
      });
    },
    [editor, pickerState, queryString],
  );

  useEffect(() => {
    if (!isPickerOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsPickerOpen(false);
        setPickerState(null);
        editor.focus();
        return;
      }
      if (!options.length) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setHighlightedIndex(index =>
          index + 1 >= options.length ? 0 : index + 1,
        );
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setHighlightedIndex(index =>
          index - 1 < 0 ? options.length - 1 : index - 1,
        );
      } else if (event.key === 'Enter') {
        event.preventDefault();
        const option = options[highlightedIndex];
        if (option) {
          selectOption(option);
        }
      }
    };
    return registerEventListener(window, 'keydown', handleKeyDown);
  }, [editor, highlightedIndex, isPickerOpen, options, selectOption]);

  useEffect(() => {
    if (!tufteMode) return;
    return editor.registerRootListener(root => {
      if (!root) return;
      const openSlashPicker = (event: KeyboardEvent) => {
        if (
          event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey ||
          event.isComposing || event.keyCode === 229 ||
          editor.isComposing() || !editor.isEditable()
        ) return;
        const block = editor.read('latest', () => {
          const selection = $getSelection();
          if (!$isRangeSelection(selection) || !selection.isCollapsed()) return null;
          const node = selection.anchor.getNode();
          const paragraph = $isTextNode(node) ? node.getParent() : node;
          if (!$isParagraphNode(paragraph) || $getContainingNote(paragraph)) return null;
          const scope = $getScope(paragraph);
          if (scope?.type !== 'tufte-section') return null;
          const rect = editor.getElementByKey(paragraph.getKey())?.getBoundingClientRect();
          if (!rect) return null;
          if ($isTextNode(node)) {
            if (node.hasFormat('code')) return null;
            const offset = selection.anchor.offset;
            const previous = node.getPreviousSibling();
            const preceding = offset === 0 ? previous?.getTextContent() : node.getTextContent().slice(0, offset);
            if ((previous || offset > 0) && (!preceding || !/\s$/.test(preceding))) return null;
          } else if (paragraph.getTextContentSize() !== 0) {
            return null;
          }
          return {key: paragraph.getKey(), scope, rect};
        });
        if (!block) return;
        event.preventDefault();
        editor.update(() => {
          const selection = $getSelection();
          if (!$isRangeSelection(selection)) return;
          selection.insertText('/');
          const after = $getSelection();
          if (!$isRangeSelection(after)) return;
          const node = after.anchor.getNode();
          if (!$isTextNode(node) || node.getParent()?.getKey() !== block.key) return;
          const offset = after.anchor.offset - 1;
          const text = node.getTextContent();
          if (offset < 0 || text[offset] !== '/') return;
          setPickerPosition({
            left: Math.max(8, Math.min(block.rect.left, window.innerWidth - 288)) + window.scrollX,
            top: Math.max(8, Math.min(block.rect.bottom + 8, window.innerHeight - 220)) + window.scrollY,
          });
          setPickerState({
            insertBefore: false, targetNodeKey: block.key, scope: block.scope,
            slash: {key: node.getKey(), offset, text},
          });
          setQueryString('');
          setHighlightedIndex(0);
          setIsPickerOpen(true);
        });
      };
      root.addEventListener('keydown', openSlashPicker, true);
      return () => root.removeEventListener('keydown', openSlashPicker, true);
    });
  }, [editor, tufteMode]);

  useEffect(() => {
    if (!tufteMode) return;
    return editor.registerRootListener(root => {
      if (!root) return;
      function remember(event: PointerEvent) {
        const target = getComposedEventTarget(event);
        if (event.pointerType === 'touch' && target instanceof HTMLElement) {
          touchedBlock.current = getNestedBlock(target, event);
        }
      }
      root.addEventListener('pointerup', remember, true);
      return () => {
        touchedBlock.current = null;
        root.removeEventListener('pointerup', remember, true);
      };
    });
  }, [editor, getNestedBlock, tufteMode]);

  function openMobilePicker(event: React.MouseEvent<HTMLButtonElement>) {
    if (!editor.isEditable() || editor.isComposing()) return;
    const state = editor.read(() => {
      const selection = $getSelection();
      const touched = touchedBlock.current;
      const selected = $isNodeSelection(selection) ? selection.getNodes()[0] : null;
      const focus = $isRangeSelection(selection) && selection.isCollapsed() ? selection.focus.getNode() : null;
      const target = selected ??
        (touched && editor.getRootElement()?.contains(touched) ? $getNearestNodeFromDOMNode(touched) : focus);
      for (let node = target; node; node = node.getParent()) {
        const scope = $getScope(node);
        if (scope) return {scope, targetNodeKey: node.getKey(), insertBefore: false};
      }
      return null;
    });
    if (!state) {
      setDragNotice('Place the cursor in a document block first.');
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    setPickerPosition({
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 288)) + window.scrollX,
      top: Math.max(8, Math.min(rect.bottom + 8, window.innerHeight - 220)) + window.scrollY,
    });
    setPickerState(state);
    setQueryString('');
    setHighlightedIndex(0);
    setIsPickerOpen(true);
  }

  function openComponentPicker(e: React.MouseEvent) {
    if (!draggableElement || !editor) {
      return;
    }

    const target = editor.read(() => {
      const resolvedNode = $getNearestNodeFromDOMNode(draggableElement);
      return (
        resolvedNode && {
          targetNodeKey: resolvedNode.getKey(),
          scope: $getScope(resolvedNode),
        }
      );
    });

    if (!target || (tufteMode && !target.scope)) {
      return;
    }

    const insertBefore = e.altKey || e.ctrlKey;
    const rect = menuRef.current?.getBoundingClientRect();
    setPickerPosition(
      rect
        ? {
            left: rect.left + rect.width + window.scrollX + 8,
            top: rect.top + window.scrollY,
          }
        : null,
    );
    setPickerState({insertBefore, ...target});
    setQueryString('');
    setHighlightedIndex(0);
    setIsPickerOpen(true);
  }

  return (
    <>
      {modal}
      {touchActions && ReactDOM.createPortal(
        <button type="button" className="tufte-touch-block-actions"
          onMouseDown={event => event.preventDefault()} onClick={openMobilePicker}>
          Insert After Block
        </button>,
        touchActions,
      )}
      {isPickerOpen && pickerPosition
        ? ReactDOM.createPortal(
            <div
              className="typeahead-popover component-picker-menu draggable-block-component-picker"
              ref={pickerRef}
              style={{
                ...(tufteMode ? headingPreviewStyle(editor) : undefined),
                left: pickerPosition.left,
                position: 'absolute',
                top: pickerPosition.top,
                zIndex: 10,
              }}>
              <input
                className="component-picker-search"
                placeholder="Filter document elements…"
                value={queryString}
                ref={searchInputRef}
                onChange={event => setQueryString(event.target.value)}
              />
              <ul>
                {options.map((option, i: number) => {
                  const group = tufteMode
                    ? scopedBlocks.find(block => block.title === option.title)
                        ?.group
                    : undefined;
                  const previousGroup = scopedBlocks.find(
                    block => block.title === options[i - 1]?.title,
                  )?.group;
                  return (
                    <Fragment key={option.key}>
                      {group && group !== previousGroup && (
                        <li
                          className="tufte-menu-group-label"
                          role="presentation">
                          {group}
                        </li>
                      )}
                      <ComponentPickerMenuItem
                        index={i}
                        isSelected={highlightedIndex === i}
                        onClick={() => {
                          setHighlightedIndex(i);
                          selectOption(option);
                        }}
                        onMouseEnter={() => setHighlightedIndex(i)}
                        option={option}
                      />
                    </Fragment>
                  );
                })}
              </ul>
            </div>,
            anchorElem.ownerDocument.body,
          )
        : null}
      {tufteMode && <p className="tufte-block-drag-notice" aria-live="polite">{dragNotice}</p>}
      <DraggableBlockPlugin_EXPERIMENTAL
        anchorElem={anchorElem}
        menuRef={menuRef}
        targetLineRef={targetLineRef}
        menuComponent={
          <div ref={menuRef} className="icon draggable-block-menu" onDragStart={clearDragNotice}>
            <button
              title="Click to add below"
              aria-label="Insert below"
              className="icon icon-plus"
              onClick={openComponentPicker}
            />
            <div
              className="icon"
              onMouseDown={event => {
                // A handle press can commit the IME before dragstart sees it.
                if (tufteMode && editor.isComposing()) event.preventDefault();
              }}
              title={tufteMode ? "Drag to move. Hold Alt to move between sections." : undefined}
            />
          </div>
        }
        targetLineComponent={
          <div ref={targetLineRef} className="draggable-block-target-line" />
        }
        isOnMenu={isOnMenu}
        onElementChanged={setDraggableElement}
        getNestedBlock={getNestedBlock}
        canMoveBlock={tufteMode ? $canMoveTufteBlock : undefined}
        onRejectedDrop={tufteMode ? rejectDrop : undefined}
      />
    </>
  );
}
