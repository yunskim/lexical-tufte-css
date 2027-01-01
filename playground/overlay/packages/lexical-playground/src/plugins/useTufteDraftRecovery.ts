import {embeddedBlog} from './blogWriter';
import type {TufteDocument} from '@lexical-tufte/document';
import {$getRoot, $isParagraphNode, type LexicalEditor} from 'lexical';
import {useEffect, useRef, useState} from 'react';

import {
  checkedPlaygroundDocument,
  sameDocument,
  snapshotPlaygroundDocument,
} from './tufteDocumentIO';

const prefix = 'lexical-tufte-css:playground-recovery:1:';

export type RecoveryDraft = {
  manual: boolean;
  key: string;
  updatedAt: number;
  schemaVersion: 1 | 2;
  document: TufteDocument;
};

export function saveLocalVersion(document: TufteDocument, schemaVersion: 1 | 2) {
  // Manual versions are not the autosave slot removed by Save JSON.
  window.localStorage.setItem(prefix + crypto.randomUUID(), JSON.stringify({
    manual: true, updatedAt: Date.now(), schemaVersion, document,
  }));
}

export function listRecoveryDrafts(): RecoveryDraft[] {
  const drafts: RecoveryDraft[] = [];
  const storage = window.localStorage;
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (!key?.startsWith(prefix)) continue;
    const source = storage.getItem(key);
    if (!source) continue;
    try {
      const {updatedAt, schemaVersion, document, manual} = JSON.parse(source);
      if (
        !Number.isFinite(updatedAt) ||
        (schemaVersion !== 1 && schemaVersion !== 2)
      )
        continue;
      drafts.push({
        key,
        manual: manual === true,
        updatedAt,
        schemaVersion,
        document: checkedPlaygroundDocument(document),
      });
    } catch {
      // One unreadable entry must not prevent access to the other drafts.
    }
  }
  return drafts.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function useTufteDraftRecovery(
  editor: LexicalEditor,
  metadata: {current: TufteDocument},
  schemaVersion: {current: 1 | 2},
) {
  const [status, setStatus] = useState('Saved');
  const timer = useRef<number | undefined>(undefined);
  const key = useRef<string | null>(null);
  const baseline = useRef<TufteDocument | null>(null);
  const dirty = useRef(false);

  function currentDocument() {
    return snapshotPlaygroundDocument(
      editor.getEditorState(),
      metadata.current,
    );
  }

  function flush() {
    window.clearTimeout(timer.current);
    if (!dirty.current) return;
    try {
      const document = currentDocument();
      if (baseline.current && sameDocument(baseline.current, document)) {
        markSaved(document);
        return;
      }
      key.current ??= prefix + crypto.randomUUID();
      window.localStorage.setItem(
        key.current,
        JSON.stringify({
          updatedAt: Date.now(),
          schemaVersion: schemaVersion.current,
          document,
        }),
      );
      setStatus('Recovery saved locally · Unsaved changes');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setStatus('Recovery error · ' + message);
      throw new Error(
        'Unsaved changes could not be preserved locally. ' + message,
      );
    }
  }

  function schedule() {
    dirty.current = true;
    setStatus('Unsaved changes · Saving recovery…');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      try {
        flush();
      } catch {
        /* The status already describes the failure. */
      }
    }, 350);
  }

  function markSaved(document: TufteDocument) {
    window.clearTimeout(timer.current);
    baseline.current = document;
    dirty.current = false;
    const savedKey = key.current;
    key.current = null;
    try {
      if (savedKey) window.localStorage.removeItem(savedKey);
      setStatus('Saved');
    } catch {
      setStatus('Saved · An earlier recovery copy could not be removed');
    }
  }

  function replaceBaseline(document: TufteDocument, recovered = false) {
    // A previous document's private copy stays in the recovery list.
    key.current = null;
    if (recovered) {
      baseline.current = null;
      schedule();
    } else {
      markSaved(document);
    }
  }

  useEffect(() => {
    if(embeddedBlog)return;
    try {
      baseline.current = currentDocument();
    } catch {
      baseline.current = null;
    }
    const unregister = editor.registerUpdateListener(
      ({editorState, dirtyElements, dirtyLeaves}) => {
        if (!dirtyElements.size && !dirtyLeaves.size) return;
        if (!baseline.current && !dirty.current && editorState.read(() => {
          const root = $getRoot();
          const first = root.getFirstChild();
          return root.isEmpty() ||
            (root.getChildrenSize() === 1 && $isParagraphNode(first) && first.isEmpty());
        })) return;
        try {
          if (
            baseline.current &&
            sameDocument(baseline.current, currentDocument())
          ) {
            if (dirty.current) markSaved(baseline.current);
            return;
          }
        } catch {
          /* Validation details will be reported by the recovery write. */
        }
        schedule();
      },
    );
    function preserveOnLeave() {
      try {
        flush();
      } catch {
        /* Preserve the last valid write. */
      }
    }
    function beforeUnload(event: BeforeUnloadEvent) {
      if (!dirty.current) return;
      preserveOnLeave();
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('pagehide', preserveOnLeave);
    window.addEventListener('beforeunload', beforeUnload);
    return () => {
      unregister();
      window.removeEventListener('pagehide', preserveOnLeave);
      window.removeEventListener('beforeunload', beforeUnload);
      window.clearTimeout(timer.current);
    };
  }, [editor, metadata, schemaVersion]);

  return {status, flush, markSaved, replaceBaseline, currentDocument, dirty};
}
