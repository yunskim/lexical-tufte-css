/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

import {getExtensionDependencyFromEditor, signal} from '@lexical/extension';
import {CharacterLimitPlugin} from '@lexical/react/LexicalCharacterLimitPlugin';
import {useLexicalComposerContext} from '@lexical/react/LexicalComposerContext';
import {useSignalValue} from '@lexical/react/useExtensionSignalValue';
import {CAN_USE_DOM, registerEventListener} from 'lexical';
import {type JSX, useCallback, useEffect, useMemo, useRef, useState} from 'react';

import {useSettings} from './context/SettingsContext';
import {TufteDocumentContext} from './context/TufteDocumentContext';
import {useSynchronizeSettings} from './hooks/useSynchronizeSettings';
import ActionsPlugin from './plugins/ActionsPlugin';
import AutoEmbedPlugin from './plugins/AutoEmbedPlugin';
import CodeActionMenuPlugin from './plugins/CodeActionMenuPlugin';
import ComponentPickerPlugin from './plugins/ComponentPickerPlugin';
import ContextMenuPlugin from './plugins/ContextMenuPlugin';
import TuftePlaygroundPlugin from './plugins/TuftePlaygroundPlugin';
import DraggableBlockPlugin from './plugins/DraggableBlockPlugin';
import EmojiPickerPlugin from './plugins/EmojiPickerPlugin';
import {ExcalidrawPlugin} from './plugins/ExcalidrawExtension';
import FloatingLinkEditorPlugin from './plugins/FloatingLinkEditorPlugin';
import FloatingTextFormatToolbarPlugin from './plugins/FloatingTextFormatToolbarPlugin';
import TufteSelectionToolbar from './plugins/FloatingTextFormatToolbarPlugin/TufteSelectionToolbar';
import {MentionsPlugin} from './plugins/MentionsExtension';
import FloatingRubyEditorPlugin from './plugins/RubyExtension/FloatingRubyEditor';
import {ShortcutsExtension} from './plugins/ShortcutsExtension';
import SpeechToTextPlugin from './plugins/SpeechToTextPlugin';
import TableCellActionMenuPlugin from './plugins/TableActionMenuPlugin';
import TableCellResizer from './plugins/TableCellResizer';
import TableFitNestedTablePlugin from './plugins/TableFitNestedTablePlugin';
import TableHoverActionsV2Plugin from './plugins/TableHoverActionsV2Plugin';
import TableOfContentsPlugin from './plugins/TableOfContentsPlugin';
import TableScrollShadowPlugin from './plugins/TableScrollShadowPlugin';
import ToolbarPlugin from './plugins/ToolbarPlugin';
import TreeViewPlugin from './plugins/TreeViewPlugin';
import ContentEditable from './ui/ContentEditable';
import {embeddedBlog} from './plugins/blogWriter';
import {tufteSampleDocument} from './plugins/tufteSampleState';

export default function Editor(): JSX.Element {
  const tufteDocument = useRef(tufteSampleDocument);
  const {
    settings: {
      isCollab,
      useCollabV2,
      isCharLimit,
      hasFitNestedTables,
      isCharLimitUtf8,
      isRichText,
      showTreeView,
      showTableOfContents,
      shouldUseLexicalContextMenu,
      shouldPreserveNewLinesInMarkdown,
    },
  } = useSettings();
  const tufteMode = isRichText && !isCollab;
  // Mirror the settings context onto the editor's reactive extension config
  // signals (NOT via App.tsx's DynamicSettings, which would rebuild the
  // editor). See the hook for details.
  useSynchronizeSettings();
  const placeholder = isCollab
    ? 'Enter some collaborative rich text...'
    : isRichText
      ? 'Enter some rich text...'
      : 'Enter some plain text...';
  const [touchActions, setTouchActions] = useState<HTMLDivElement | null>(null);
  const [floatingAnchorElem, setFloatingAnchorElem] =
    useState<HTMLDivElement | null>(null);
  const [isSmallWidthViewport, setIsSmallWidthViewport] =
    useState<boolean>(false);
  const [editor] = useLexicalComposerContext();
  const [activeEditor, setActiveEditor] = useState(editor);
  // The link edit mode state lives on the ShortcutsExtension output so the
  // insert-link keyboard shortcut can set it without any React coupling
  // (the extension is only present in rich text configurations)
  const isLinkEditModeSignal = useMemo(
    () =>
      isRichText
        ? getExtensionDependencyFromEditor(editor, ShortcutsExtension).output
            .isLinkEditMode
        : signal(false),
    [editor, isRichText],
  );
  const isLinkEditMode = useSignalValue(isLinkEditModeSignal);
  const setIsLinkEditMode = useCallback(
    (nextIsLinkEditMode: boolean) => {
      if (isRichText) {
        getExtensionDependencyFromEditor(
          editor,
          ShortcutsExtension,
        ).output.isLinkEditMode.value = nextIsLinkEditMode;
      }
    },
    [editor, isRichText],
  );
  const [isRubyEditMode, setIsRubyEditMode] = useState<boolean>(false);

  const onRef = (_floatingAnchorElem: HTMLDivElement) => {
    if (_floatingAnchorElem !== null) {
      setFloatingAnchorElem(_floatingAnchorElem);
    }
  };

  useEffect(() => {
    const updateViewPortWidth = () => {
      const isNextSmallWidthViewport =
        CAN_USE_DOM && window.matchMedia('(max-width: 1025px)').matches;

      if (isNextSmallWidthViewport !== isSmallWidthViewport) {
        setIsSmallWidthViewport(isNextSmallWidthViewport);
      }
    };
    updateViewPortWidth();
    return registerEventListener(window, 'resize', updateViewPortWidth);
  }, [isSmallWidthViewport]);

  return (
    <TufteDocumentContext.Provider value={tufteDocument}>
      {tufteMode && <link rel="stylesheet" href="/tufte-sample/editor.css" />}
      {isRichText && (
        <ToolbarPlugin
          editor={editor}
          activeEditor={activeEditor}
          setActiveEditor={setActiveEditor}
          setIsLinkEditMode={setIsLinkEditMode}
          setIsRubyEditMode={setIsRubyEditMode}
        />
      )}
      <div
        className={`editor-container ${!embeddedBlog && showTreeView ? 'tree-view' : ''} ${
          !isRichText ? 'plain-text' : ''
        }`}>
        {tufteMode && (
          <div ref={setTouchActions} className="tufte-touch-actions" role="group" aria-label="Touch block editing" />
        )}
        {!tufteMode && (
          <>
            <ComponentPickerPlugin />
            <EmojiPickerPlugin />
            <AutoEmbedPlugin />
            <MentionsPlugin />
            <SpeechToTextPlugin />
          </>
        )}
        {isRichText ? (
          <>
            <div
              className={
                isCollab ? 'editor-scroller' : 'editor-scroller tufte-document tufte-editor-theme'
              }>
              <div className="editor" ref={onRef}>
                <ContentEditable ariaLabel={tufteMode ? "Tufte document" : undefined} placeholder={placeholder} />
              </div>
            </div>
            {hasFitNestedTables ? <TableFitNestedTablePlugin /> : null}
            <TableCellResizer />
            <TableScrollShadowPlugin />
            {!tufteMode && <ExcalidrawPlugin />}
            {floatingAnchorElem && (
              <>
                <FloatingLinkEditorPlugin
                  anchorElem={floatingAnchorElem}
                  isLinkEditMode={isLinkEditMode}
                  setIsLinkEditMode={setIsLinkEditMode}
                />
                {!tufteMode && (
                  <FloatingRubyEditorPlugin
                    anchorElem={floatingAnchorElem}
                    isRubyEditMode={isRubyEditMode}
                    setIsRubyEditMode={setIsRubyEditMode}
                  />
                )}
                {tufteMode && (
                  <TufteSelectionToolbar
                    anchorElem={floatingAnchorElem}
                    setIsLinkEditMode={setIsLinkEditMode}
                  />
                )}
                <TableCellActionMenuPlugin
                  anchorElem={floatingAnchorElem}
                  cellMerge={!tufteMode}
                  tufteMode={tufteMode}
                />
              </>
            )}
            {floatingAnchorElem && (tufteMode || !isSmallWidthViewport) && (
              <>
                <DraggableBlockPlugin
                  anchorElem={floatingAnchorElem}
                  tufteMode={tufteMode}
                  touchActions={touchActions}
                />
                {!tufteMode && (
                  <CodeActionMenuPlugin anchorElem={floatingAnchorElem} />
                )}
                <TableHoverActionsV2Plugin anchorElem={floatingAnchorElem} />
                {!tufteMode && (
                  <FloatingTextFormatToolbarPlugin
                    anchorElem={floatingAnchorElem}
                    setIsLinkEditMode={setIsLinkEditMode}
                    isRubyEditMode={isRubyEditMode}
                  />
                )}
              </>
            )}
          </>
        ) : (
          <ContentEditable placeholder={placeholder} />
        )}
        {(isCharLimit || isCharLimitUtf8) && (
          <CharacterLimitPlugin
            charset={isCharLimit ? 'UTF-16' : 'UTF-8'}
            maxLength={5}
          />
        )}
        <div>{showTableOfContents && <TableOfContentsPlugin />}</div>
        {(tufteMode || shouldUseLexicalContextMenu) && (
          <ContextMenuPlugin tufteEnabled={tufteMode} touchActions={touchActions} />
        )}
        {tufteMode ? (
          <TuftePlaygroundPlugin metadata={tufteDocument} />
        ) : (
          <ActionsPlugin
            shouldPreserveNewLinesInMarkdown={shouldPreserveNewLinesInMarkdown}
            useCollabV2={useCollabV2}
          />
        )}
      </div>
      {!embeddedBlog && showTreeView && <TreeViewPlugin />}
    </TufteDocumentContext.Provider>
  );
}
