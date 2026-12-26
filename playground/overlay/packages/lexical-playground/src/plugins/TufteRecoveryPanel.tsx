import type {TufteDocument} from '@lexical-tufte/document';
import {useState} from 'react';

import {sameDocument} from './tufteDocumentIO';
import type {RecoveryDraft} from './useTufteDraftRecovery';

function changedFields(before: TufteDocument, after: TufteDocument): string[] {
  const fields: string[] = [];
  function compare(left: unknown, right: unknown, path: string) {
    if (left === right || fields.length > 50) return;
    if (typeof left === 'object' && left && typeof right === 'object' && right &&
        Array.isArray(left) === Array.isArray(right)) {
      const a = left as Record<string, unknown>;
      const b = right as Record<string, unknown>;
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
        compare(a[key], b[key], Array.isArray(left) ? path + '[' + key + ']' : path + '.' + key);
      }
      return;
    }
    fields.push(path);
  }
  compare(before, after, '$');
  return fields;
}

export default function TufteRecoveryPanel({
  drafts: initialDrafts,
  current,
  dirty,
  restore,
}: {
  drafts: RecoveryDraft[];
  current: TufteDocument | null;
  dirty: boolean;
  restore: (draft: RecoveryDraft) => void;
}) {
  const [drafts, setDrafts] = useState(initialDrafts);
  const [selected, setSelected] = useState<RecoveryDraft>();
  const [error, setError] = useState('');
  const [showComparison, setShowComparison] = useState(false);
  const changed =
    selected && current && !sameDocument(current, selected.document);
  const differences = selected && current && changed && showComparison ? changedFields(current, selected.document) : [];
  return (
    <div className="tufte-recovery-panel">
      <p>
        Recovery copies are private to this browser. Restoring leaves existing
        HTML exports intact.
      </p>
      {drafts.length === 0 ? (
        <p>No local recovery copies.</p>
      ) : (
        <label>
          Recovery copy
          <select
            value={selected?.key ?? ''}
            onChange={(event) => {
              setSelected(
                drafts.find((draft) => draft.key === event.currentTarget.value),
              );
              setError('');
            }}
          >
            <option value="">Select a recovery copy</option>
            {drafts.map((draft) => (
              <option key={draft.key} value={draft.key}>
                {draft.manual ? 'Version · ' : ''}{draft.document.title} ·{' '}
                {new Date(draft.updatedAt).toLocaleString()}
              </option>
            ))}
          </select>
        </label>
      )}
      {selected && (
        <>
          {changed && dirty && current?.id === selected.document.id && (
            <p role="alert">
              Recovery conflict · The current document has different unsaved
              changes.
            </p>
          )}
          <details onToggle={event => setShowComparison(event.currentTarget.open)}>
            <summary>Compare current and recovery JSON</summary>
            {showComparison && differences.length > 0 && (
              <>
                <h3>Changed Fields</h3>
                {differences.length > 50 && <p>Showing the first 50 changes.</p>}
                <ul className="tufte-recovery-differences">
                  {differences.slice(0, 50).map(path => <li key={path}><code>{path}</code></li>)}
                </ul>
              </>
            )}
            <h3>Current document</h3>
            <pre>
              {current
                ? JSON.stringify(current, null, 2)
                : 'Current document could not be validated.'}
            </pre>
            <h3>Recovery copy</h3>
            <pre>{JSON.stringify(selected.document, null, 2)}</pre>
          </details>
          <button
            type="button"
            onClick={() => {
              try {
                restore(selected);
              } catch (problem) {
                setError(
                  problem instanceof Error ? problem.message : String(problem),
                );
              }
            }}
          >
            Restore Selected Draft
          </button>
          {selected.manual && (
            <button type="button" onClick={() => {
              if (!window.confirm('Delete this local version?')) return;
              try {
                window.localStorage.removeItem(selected.key);
                setDrafts(drafts.filter(draft => draft.key !== selected.key));
                setSelected(undefined);
                setError('');
              } catch (problem) { setError(String(problem)); }
            }}>Delete Local Version</button>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
