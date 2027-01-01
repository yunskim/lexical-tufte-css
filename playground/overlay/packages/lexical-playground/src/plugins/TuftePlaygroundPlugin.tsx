import {StructureSuggestion} from './StructureSuggestion';
import {registerTufteEnter} from './tufteEnter';
import {connectBlog,embeddedBlog} from './blogWriter';
import {DOCUMENT_LIMITS, type TufteDocument} from '@lexical-tufte/document';
import {parseTufteHTMLDocument} from '@lexical-tufte/document/html-document';
import {parseTufteMediaFragment} from '@lexical-tufte/document/html-media-fragment';
import {
  BOLD_ITALIC_STAR, BOLD_ITALIC_UNDERSCORE, BOLD_STAR, BOLD_UNDERSCORE,
  ITALIC_STAR, ITALIC_UNDERSCORE, INLINE_CODE, LINK, registerMarkdownShortcuts,
} from '@lexical/markdown';
import {useLexicalComposerContext} from '@lexical/react/LexicalComposerContext';
import {
  TufteDocumentCommandsPlugin,
  TufteNoteInteractionPlugin,
  TufteNoteImageEditorPlugin,
  TufteNoteStructurePlugin,
} from '@lexical-tufte/editor-react';
import {
  registerCodeCommands,
  registerDocumentAssetCommands,
  replaceEditorDocumentState,
} from '@lexical-tufte/lexical';
import {renderArticle} from '@lexical-tufte/render';
import {COMMAND_PRIORITY_HIGH, HISTORY_PUSH_TAG, type EditorState} from 'lexical';
import {useEffect, useRef, useState} from 'react';

import '@lexical-tufte/editor-react/styles.css';
import useModal from '../hooks/useModal';
import {REPLACE_CURRENT_COMMAND, REPLACE_ALL_COMMAND} from './FindReplaceExtension';
import {DocumentCount} from './TufteWritingTools';
import TufteArticlesPreview from './TufteArticlesPreview';
import TufteRecoveryPanel from './TufteRecoveryPanel';
import {listRecoveryDrafts, saveLocalVersion, useTufteDraftRecovery} from './useTufteDraftRecovery';
import {
  checkedPlaygroundDocument,
  playgroundStoredDocument,
  readPlaygroundJSONFile,
  sameDocument,
  snapshotPlaygroundDocument,
} from './tufteDocumentIO';
import {
  playgroundEditorState,
  tufteSampleDocument,
  tufteSampleEditorState,
} from './tufteSampleState';
import './TuftePlayground.css';

function download(content: string, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], {type}));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function TuftePlaygroundPlugin({metadata}: {metadata: {current: TufteDocument}}) {
  const [editor] = useLexicalComposerContext();
  useEffect(()=>registerTufteEnter(editor),[editor]);
  // Keep Markdown text shortcuts only. Structural changes use Tufte commands.
  useEffect(() => registerMarkdownShortcuts(editor, [
    INLINE_CODE, BOLD_ITALIC_STAR, BOLD_ITALIC_UNDERSCORE,
    BOLD_STAR, BOLD_UNDERSCORE, ITALIC_STAR, ITALIC_UNDERSCORE, LINK,
  ]), [editor]);
  // Replacing the final match disables the active button. Keep Escape and
  // subsequent typing inside the search panel instead of changing the document.
  useEffect(() => {
    let frame = 0;
    const preserveFocus = () => {
      const panel = document.activeElement?.closest('.find-replace-panel');
      if (panel) {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          if (panel.isConnected && (document.activeElement === editor.getRootElement() ||
            document.activeElement === document.body)) {
            panel.querySelector<HTMLInputElement>('input')?.focus({preventScroll: true});
          }
        });
      }
      return false;
    };
    const remove = [REPLACE_CURRENT_COMMAND, REPLACE_ALL_COMMAND].map(command =>
      editor.registerCommand(command, preserveFocus, COMMAND_PRIORITY_HIGH));
    return () => {cancelAnimationFrame(frame); remove.forEach(dispose => dispose());};
  }, [editor]);
  const [notice, setNotice] = useState('');
  const [previewModal, showModal] = useModal();
  const fileInput = useRef<HTMLInputElement>(null);
  const htmlDocumentInput = useRef<HTMLInputElement>(null);
  const htmlInput = useRef<HTMLInputElement>(null);
  const openRequest = useRef(0);
  const storedSchemaVersion = useRef<1 | 2>(1);
  useEffect(()=>connectBlog(editor,metadata),[editor,metadata]);
  const recovery = useTufteDraftRecovery(editor, metadata, storedSchemaVersion);

  function installDocument(document: TufteDocument, state: EditorState, schemaVersion: 1 | 2, restore = false) {
    recovery.flush();
    metadata.current = document;
    storedSchemaVersion.current = schemaVersion;
    recovery.replaceBaseline(document, restore);
    replaceEditorDocumentState(editor, state);
  }

  function openRecovery() {
    try {
      const drafts = listRecoveryDrafts();
      let current: TufteDocument | null = null;
      try { current = recovery.currentDocument(); } catch { /* The panel identifies invalid current content. */ }
      showModal('Local Draft Recovery', close => (
        <TufteRecoveryPanel
          drafts={drafts}
          current={current}
          dirty={recovery.dirty.current}
          restore={draft => {
            if (!editor.isEditable() || editor.isComposing()) return;
            const state = editor.parseEditorState(playgroundEditorState(draft.document));
            if (!sameDocument(draft.document, snapshotPlaygroundDocument(state, draft.document))) {
              throw new Error('This recovery copy cannot be restored without changing its content.');
            }
            if (!window.confirm('Restore the selected private recovery copy?')) return;
            openRequest.current++;
            installDocument(draft.document, state, draft.schemaVersion, true);
            close();
            setNotice('Local draft restored.');
          }}
        />
      ));
    } catch (error) {
      report(error);
    }
  }

  function report(error: unknown) {
    setNotice(error instanceof Error ? error.message : String(error));
  }

  function exportDocument(format: 'json' | 'html') {
    try {
      const document = snapshotPlaygroundDocument(
        editor.getEditorState(),
        metadata.current,
      );
      if (format === 'json') {
        download(
          JSON.stringify(playgroundStoredDocument(document, storedSchemaVersion.current), null, 2),
          'application/json',
          document.id + '.json',
        );
        recovery.markSaved(document);
      } else {
        const result = renderArticle(document);
        if (!result.ok) {
          const {path, message} = result.diagnostics[0];
          throw new Error(path + ' · ' + message);
        }
        download(result.html, 'text/html;charset=utf-8', document.id + '.html');
      }
      setNotice(format === 'json' ? 'JSON saved.' : 'HTML exported.');
    } catch (error) {
      report(error);
    }
  }

  function previewArticles() {
    try {
      const current = snapshotPlaygroundDocument(
        editor.getEditorState(),
        metadata.current,
      );
      showModal('Preview Articles', () => (
        <TufteArticlesPreview
          current={current}
          exportHTML={html =>
            download(html, 'text/html;charset=utf-8', 'tufte-articles.html')
          }
        />
      ));
    } catch (error) {
      report(error);
    }
  }

  function chooseFile(input: HTMLInputElement | null) {
    if (!input) return;
    // A newer chooser replaces a pending read even if the user cancels it.
    openRequest.current++;
    input.click();
  }

  async function openDocument(file: File) {
    const request = ++openRequest.current;
    try {
      const {document, schemaVersion} = await readPlaygroundJSONFile(file);
      if (
        request !== openRequest.current ||
        !editor.isEditable() ||
        editor.isComposing()
      )
        return;
      const state = editor.parseEditorState(playgroundEditorState(document));
      if (
        !sameDocument(document, snapshotPlaygroundDocument(state, document))
      ) {
        throw new Error(
          'This JSON document could not be opened without changing its content or attributes.',
        );
      }
      installDocument(document, state, schemaVersion);
      const preview = renderArticle(document);
      setNotice(preview.ok ? 'JSON document opened.' :
        'JSON opened. Publication blocked at ' + preview.diagnostics[0].path + ' · ' +
        preview.diagnostics[0].message);
    } catch (error) {
      if (request === openRequest.current) report(error);
    }
  }

  async function openHTMLDocument(file: File) {
    const request = ++openRequest.current;
    try {
      if (file.size > DOCUMENT_LIMITS.jsonCharacters * 4) {
        throw new Error('LIMIT_EXCEEDED · $.html · HTML document exceeds the allowed size.');
      }
      const source = await file.text();
      if (request !== openRequest.current || !editor.isEditable() || editor.isComposing()) return;
      const imported = parseTufteHTMLDocument(source, {
        fallbackId: 'imported-' + crypto.randomUUID(),
      });
      if (!imported.ok) {
        const {code, path, message} = imported.diagnostics[0];
        throw new Error(code + ' · ' + path + ' · ' + message);
      }
      const candidate = imported.document;
      const expected = renderArticle(candidate);
      if (!expected.ok) {
        const {code, path, message} = expected.diagnostics[0];
        throw new Error(code + ' · ' + path + ' · ' + message);
      }
      const state = editor.parseEditorState(playgroundEditorState(candidate));
      const stored = snapshotPlaygroundDocument(state, candidate);
      const actual = renderArticle(stored);
      if (!actual.ok || actual.html !== expected.html) {
        throw new Error('HTML_IMPORT_LOSS · $.html · Opening in the editor would change the imported article.');
      }
      installDocument(stored, state, 1);
      setNotice('HTML document opened.');
    } catch (error) {
      if (request === openRequest.current) report(error);
    }
  }

  async function importHTML(file: File) {
    const request = ++openRequest.current;
    try {
      if (file.size > DOCUMENT_LIMITS.jsonCharacters * 4) {
        throw new Error('LIMIT_EXCEEDED · $.html · HTML fragment exceeds the allowed size.');
      }
      const source = await file.text();
      if (request !== openRequest.current || !editor.isEditable() || editor.isComposing()) return;
      const imported = parseTufteMediaFragment(source);
      if (!imported.ok) {
        const {code, path, message} = imported.diagnostics[0];
        throw new Error(code + ' · ' + path + ' · ' + message);
      }

      const candidate = snapshotPlaygroundDocument(editor.getEditorState(), metadata.current);
      const sections = candidate.lexicalState.root.children;
      const section = sections.at(-1);
      if (!section || section.type !== 'tufte-section') {
        throw new Error('Create a section before importing HTML blocks.');
      }
      section.children.push(...imported.blocks);
      checkedPlaygroundDocument(candidate);
      const state = editor.parseEditorState(playgroundEditorState(candidate));
      if (!sameDocument(candidate, snapshotPlaygroundDocument(state, candidate))) {
        throw new Error('This HTML fragment could not be imported without changing its content or attributes.');
      }
      editor.setEditorState(state, {tag: HISTORY_PUSH_TAG});
      setNotice(`Imported ${imported.blocks.length} HTML block(s).`);
    } catch (error) {
      if (request === openRequest.current) report(error);
    }
  }

  useEffect(
    () =>
      registerCodeCommands(editor, diagnostic => setNotice(diagnostic.message)),
    [editor],
  );

  useEffect(() => registerDocumentAssetCommands(editor, () => metadata.current.assets), [editor, metadata]);

  function loadSample() {
    if (!editor.isEditable()) {
      return;
    }
    if (
      !window.confirm('Replace the current document with the Tufte sample?')
    ) {
      return;
    }
    openRequest.current++;
    try {
      installDocument(tufteSampleDocument, editor.parseEditorState(tufteSampleEditorState), 1);
      setNotice('Tufte sample opened.');
    } catch (error) {
      report(error);
    }
  }

  return (
    <>
      <StructureSuggestion />
      <TufteDocumentCommandsPlugin onNotice={setNotice} />
      <TufteNoteStructurePlugin onNotice={setNotice} />
      <TufteNoteInteractionPlugin onNotice={setNotice} getDocumentAssets={() => metadata.current.assets} />
      <TufteNoteImageEditorPlugin onNotice={setNotice} />
      {previewModal}
      {embeddedBlog?<div className="tufte-playground-actions">
        <DocumentCount editor={editor} /><span role="status">{notice}</span>
      </div>:<div className="tufte-playground-actions">
        <button type="button" onClick={loadSample}>
          Open Tufte Sample
        </button>
        <button type="button" onClick={() => exportDocument('json')}>
          Save JSON
        </button>
        <button type="button" onClick={() => chooseFile(fileInput.current)}>
          Open JSON
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void openDocument(file);
          }}
        />
        <button type="button" onClick={() => chooseFile(htmlDocumentInput.current)}>
          Open HTML Document
        </button>
        <input
          ref={htmlDocumentInput}
          type="file"
          accept=".html,.htm,text/html"
          hidden
          onChange={event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void openHTMLDocument(file);
          }}
        />
        <button type="button" onClick={() => chooseFile(htmlInput.current)}>
          Import HTML Blocks
        </button>
        <input
          ref={htmlInput}
          type="file"
          accept=".html,.htm,text/html"
          hidden
          onChange={event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void importHTML(file);
          }}
        />
        <button type="button" onClick={() => exportDocument('html')}>
          Export HTML
        </button>
        <button type="button" onClick={previewArticles}>
          Preview Articles
        </button>
        <button type="button" onClick={() => {
          try {
            saveLocalVersion(recovery.currentDocument(), storedSchemaVersion.current);
            setNotice('Version saved in this browser. Compare or restore it in Local Draft Recovery.');
          } catch (error) { report(error); }
        }}>Save Local Version</button>
        <button type="button" onClick={openRecovery}>
          Local Draft Recovery
        </button>
        <DocumentCount editor={editor} />
        <span aria-live="polite" className="tufte-recovery-status">{recovery.status}</span>
        <span role="status">{notice}</span>
      </div>}
    </>
  );
}
