import {SelectionActions,usePlugins} from '../pluginMenus';
import {$styleTarget, inlineStyles} from '../tufteInlineStyle';
import {autoUpdate, flip, offset, shift, useFloating} from '@floating-ui/react';
import {ToolbarIcon} from '@lexical-tufte/editor-react';
import {
  $canInsertTufteNoteAt,
  $getContainingNote,
  canonicalBlockType,
} from '@lexical-tufte/lexical';
import {$isLinkNode, TOGGLE_LINK_COMMAND} from '@lexical/link';
import {useLexicalComposerContext} from '@lexical/react/LexicalComposerContext';
import {useLexicalEditable} from '@lexical/react/useLexicalEditable';
import {
  $getNodeByKey,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  getActiveElement,
  getDOMSelection,
  getDOMSelectionRangeAndPoints,
  type LexicalNode,
  type PointType,
  type RangeSelection,
} from 'lexical';
import {type Dispatch, useCallback, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';

import {actionShortcut, tufteActions as actions} from '../tufteActions';

const formats = ['bold', 'italic', 'inlineCode', 'superscript'] as const;
const noteKinds = ['sidenote', 'marginnote'] as const;
const textBlocks = new Set([
  'document-heading', 'heading', 'paragraph', 'listitem', 'quote',
  'tufte-caption', 'tufte-attribution', 'tufte-section-footer',
  'tufte-term', 'tufte-cite',
]);

function $textBlock(node: LexicalNode): LexicalNode | null {
  for (let current: LexicalNode | null = node; current; current = current.getParent()) {
    const type = canonicalBlockType(current.getType());
    if (type === 'tufte-code' || type === 'code') return null;
    if (textBlocks.has(type)) return current;
  }
  return null;
}

function $selectionOptions(selection: RangeSelection, multi=false) {
  if (selection.isCollapsed() || !selection.getTextContent().trim()) return null;
  const first = selection.anchor.getNode();
  const last = selection.focus.getNode();
  const block = $textBlock(first);
  const nodes = selection.getNodes();
  const endBlock=$textBlock(last);
  if(multi && block && endBlock && !block.is(endBlock) && !nodes.some(n=>$getContainingNote(n)))
    return {formats:[],notes:[] as (typeof noteKinds)[number][],link:false,editLink:false,style:null};
  if (
    !block?.is($textBlock(last)) ||
    $getContainingNote(first) ||
    $getContainingNote(last) ||
    nodes.some(node => $getContainingNote(node) !== null)
  ) return null;

  const heading = block.getType() === 'document-heading';
  const end = selection.isBackward() ? selection.anchor : selection.focus;
  const firstLink = first.getParents().find($isLinkNode);
  let inLink = false;
  let inHostLink = false;
  for (const node of nodes) {
    for (let current: LexicalNode | null = node; current; current = current.getParent()) {
      if ($isLinkNode(current)) inLink = true;
      if (current.getType() === 'host-link') inHostLink = true;
      if (current.is(block)) break;
    }
  }
  return {
    formats: heading ? (['inlineCode'] as const) : formats,
    link: !heading && !inHostLink && !inLink,
    editLink: firstLink && last.getParents().some(node => node.is(firstLink)),
    style: heading ? null : $styleTarget(selection),
    notes: heading ? [] : noteKinds.filter(kind =>
      $canInsertTufteNoteAt(end.getNode(), kind, end.offset),
    ),
  };
}

function $pointIsValid(point: PointType): boolean {
  const node = $getNodeByKey(point.key);
  if (!node?.isAttached() || point.offset < 0) return false;
  return point.type === 'text'
    ? $isTextNode(node) && point.offset <= node.getTextContentSize()
    : $isElementNode(node) && point.offset <= node.getChildrenSize();
}

export default function TufteSelectionToolbar({
  anchorElem,
  setIsLinkEditMode,
}: {
  anchorElem: HTMLElement;
  setIsLinkEditMode: Dispatch<boolean>;
}) {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const plugins=usePlugins(editor).filter(p=>p.prompt||p.items?.some(i=>i.selection));
  const multi=plugins.length>0;
  const [selection, setSelection] = useState<RangeSelection | null>(null);
  const [options, setOptions] = useState<ReturnType<typeof $selectionOptions>>(null);
  const popup = useRef<HTMLDivElement>(null);
  const dismissed = useRef<RangeSelection | null>(null);
  const composing = useRef(false);
  const dragging = useRef(false);
  const {refs, floatingStyles, isPositioned} = useFloating({
    open: selection !== null && editable,
    placement: 'top',
    strategy: 'fixed',
    middleware: [
      offset(8),
      flip(() => {
        const toolbar = anchorElem.ownerDocument.querySelector('.toolbar.tufte-toolbar');
        return {padding: {top: Math.max(8, (toolbar?.getBoundingClientRect().bottom ?? 0) + 8), bottom: 8}};
      }),
      shift({padding: 8, crossAxis: true}),
    ],
    whileElementsMounted: autoUpdate,
  });

  const {setFloating, setPositionReference} = refs;
  const setPopup = useCallback((node: HTMLDivElement | null) => {
    popup.current = node;
    setFloating(node);
  }, [setFloating]);

  useEffect(() => editor.registerRootListener(root => {
    if (!root) {
      setSelection(null);
      return;
    }
    const owner = root.ownerDocument;
    const view = owner.defaultView;
    if (!view) return;
    const events = new AbortController();
    let frame = 0;
    const hide = () => {
      setSelection(null);
      setOptions(null);
    };
    const dismiss = () => {
      editor.read('latest', () => {
        const current = $getSelection();
        dismissed.current = $isRangeSelection(current) ? current.clone() : null;
      });
      hide();
    };
    const update = () => {
      if (!editor.isEditable() || editor.isComposing() || composing.current || dragging.current) {
        hide();
        return;
      }
      if (popup.current?.contains(getActiveElement(root))) return;
      editor.read('latest', () => {
        const current = $getSelection();
        const native = getDOMSelection(view);
        if (!$isRangeSelection(current) || !native || !root.contains(getActiveElement(root))) {
          hide();
          return;
        }
        const {points, range} = getDOMSelectionRangeAndPoints(native, root);
        if (
          !range || range.collapsed ||
          !root.contains(points.anchorNode) || !root.contains(points.focusNode) ||
          current.is(dismissed.current)
        ) {
          hide();
          return;
        }
        dismissed.current = null;
        const next = $selectionOptions(current,multi);
        if (!next) {
          hide();
          return;
        }
        setPositionReference({getBoundingClientRect: () => range.getBoundingClientRect(), contextElement: root});
        setOptions(next);
        setSelection(current.clone());
      });
    };
    const queueUpdate = () => {
      view.cancelAnimationFrame(frame);
      frame = view.requestAnimationFrame(update);
    };
    const finishDrag = () => {
      dragging.current = false;
      queueUpdate();
    };
    const listen = (target: EventTarget, name: string, handler: EventListener) =>
      target.addEventListener(name, handler, {capture: true, signal: events.signal});
    listen(owner, 'selectionchange', queueUpdate);
    listen(owner, 'focusin', queueUpdate);
    listen(owner, 'pointerdown', event => {
      const toolbar = popup.current;
      if (!toolbar) return;
      const path = event.composedPath();
      if (!path.includes(root) && !path.includes(toolbar)) dismiss();
    });
    listen(root, 'compositionstart', () => {composing.current = true; hide();});
    listen(root, 'compositionend', () => {composing.current = false; queueUpdate();});
    listen(root, 'dragstart', () => {dragging.current = true; hide();});
    listen(owner, 'drop', finishDrag);
    listen(owner, 'dragend', finishDrag);
    listen(root, 'keydown', event => {
      const key = event as KeyboardEvent;
      if (
        key.isComposing || key.keyCode === 229 || composing.current ||
        dragging.current || editor.isComposing()
      ) return;
      if (key.key === 'Escape' && popup.current) {
        // Lexical's regular Escape handler blurs the editor.
        key.preventDefault();
        key.stopPropagation();
        dismiss();
        return;
      }
      if (
        key.altKey && key.shiftKey && !key.ctrlKey && !key.metaKey && key.code === 'KeyF' &&
        popup.current
      ) {
        key.preventDefault();
        popup.current.querySelector('button')?.focus();
      }
    });
    const unregister = editor.registerUpdateListener(queueUpdate);
    queueUpdate();
    return () => {
      unregister();
      view.cancelAnimationFrame(frame);
      events.abort();
      composing.current = false;
      dragging.current = false;
      dismissed.current = null;
    };
  }), [editor, setPositionReference,multi]);

  if (!editable || !selection || !options) return null;
  const current = selection;

  function run(action: (typeof formats)[number] | (typeof noteKinds)[number] | 'link' | (typeof inlineStyles)[number] | 'removeStyle') {
    editor.update(() => {
      if (!editor.isEditable() || editor.isComposing() || composing.current || dragging.current) return;
      if (!$pointIsValid(current.anchor) || !$pointIsValid(current.focus)) return;
      const available = $selectionOptions(current);
      if (!available) return;
      if (action === 'sidenote' || action === 'marginnote') {
        if (!available.notes.includes(action)) return;
        const caret = current.clone();
        const end = caret.isBackward() ? caret.anchor : caret.focus;
        caret.anchor.set(end.key, end.offset, end.type);
        caret.focus.set(end.key, end.offset, end.type);
        $setSelection(caret);
        actions[action].run(editor);
      } else if (action === 'link') {
        if (!available.link) return;
        $setSelection(current.clone());
        setIsLinkEditMode(true);
        editor.dispatchCommand(TOGGLE_LINK_COMMAND, 'https://');
      } else if (available.formats.some(format => format === action) ||
          (available.style && (action === 'removeStyle' || inlineStyles.some(id => id === action)))) {
        $setSelection(current.clone());
        actions[action].run(editor);
      }
    });
  }

  return createPortal(
    <div
      ref={setPopup}
      className="tufte-selection-toolbar"
      role="toolbar"
      aria-label="Floating text format toolbar"
      style={{...floatingStyles, visibility: isPositioned ? undefined : 'hidden'}}
      onMouseDown={event => event.preventDefault()}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing || composing.current) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          dismissed.current = current;
          setSelection(null);
          editor.focus();
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
          const index = buttons.findIndex(button => button === event.target);
          if (index === -1) return;
          const step = event.key === 'ArrowRight' ? 1 : -1;
          buttons[(index + step + buttons.length) % buttons.length]?.focus();
          event.preventDefault();
        }
      }}>
      {plugins.map(plugin=><SelectionActions key={[plugin.id,current.anchor.key,current.anchor.offset,current.focus.key,current.focus.offset].join(":")} plugin={plugin} selection={current}/>)}
      {[...options.formats, ...(options.link ? ['link' as const] : []), ...options.notes].map(id => {
        const action = actions[id];
        const shortcut = actionShortcut(action);
        const format = id === 'inlineCode' ? 'code' :
          id === 'link' || id === 'sidenote' || id === 'marginnote' ? null : id;
        return (
          <button
            key={id}
            type="button"
            aria-label={action.title}
            aria-keyshortcuts={shortcut?.aria}
            aria-pressed={format ? current.hasFormat(format) : undefined}
            title={shortcut ? `${action.title} (${shortcut.title})` : action.title}
            onClick={() => run(id)}>
            <ToolbarIcon name={action.icon} />
          </button>
        );
      })}
      {options.editLink && (
        <button type="button" aria-label="Edit Link" title="Edit Link"
          onClick={() => setIsLinkEditMode(true)}>
          <ToolbarIcon name="edit" />
        </button>
      )}
      {options.style && (
        <div role="group" aria-label="Tufte Styles" className="tufte-selection-styles">
          {inlineStyles.map(id => (
            <button key={id} type="button" aria-pressed={options.style?.kind === id}
              onClick={() => run(options.style?.kind === id ? 'removeStyle' : id)}>
              {actions[id].title}
            </button>
          ))}
        </div>
      )}
    </div>,
    anchorElem.ownerDocument.body,
  );
}
