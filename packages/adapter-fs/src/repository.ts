import {createPostBackupV2, preparePostRevisionV2, restorePostBackupV2, validatePostRecordV2,
  type PostRecordV2, type PostRevisionStoreV2, type Result} from '@lexical-tufte/document';
import type {PublicationState, PublishedSnapshot, RecoverySlot} from '@lexical-tufte/blog';
import {AtomicStore, failure, portableIdentifier, portableSlug, success} from './storage.js';

export type Entry = {
  draft: PostRecordV2;
  head: PublicationState;
  history: PublishedSnapshot[];
  recovery: RecoverySlot[];
  aliases: string[];
};

type State = {version: 1; entries: Entry[]};

export const emptyHead = (): PublicationState => ({
  generation: 0, snapshotId: null, lastSnapshotId: null, firstPublishedAt: null, publishedAt: null, publishedRevision: null,
});

function storedState(value: unknown): value is State {
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1 ||
    !('entries' in value) || !Array.isArray(value.entries)) return false;
  return value.entries.every(entry => entry && entry.head && Array.isArray(entry.history) &&
    Array.isArray(entry.recovery) && Array.isArray(entry.aliases) && validatePostRecordV2(entry.draft).ok);
}

function owner(state: State, slug: string) {
  const key = slug.toLowerCase();
  return state.entries.find(entry => [entry.draft.metadata.slug, ...entry.aliases].some(known => known.toLowerCase() === key));
}

export class FilePostRepository implements PostRevisionStoreV2 {
  private readonly store: AtomicStore<State>;

  constructor(directory: string) {
    this.store = new AtomicStore<State>(directory, () => ({version: 1, entries: []}), storedState);
  }

  async insert(input: unknown): Promise<Result<PostRecordV2>> {
    const checked = validatePostRecordV2(input);
    if (!checked.ok) return checked;
    const draft = checked.value;
    if (!portableIdentifier(draft.document.id) || !portableSlug(draft.metadata.slug))
      return failure('INVALID_PORTABLE_IDENTITY', 'Document ID and slug must be portable');
    if (draft.metadata.revision !== 1 || draft.metadata.status !== 'draft')
      return failure('INVALID_NEW_DRAFT', 'A new draft must start at revision 1');
    return this.store.write(state => {
      if (state.entries.some(entry => entry.draft.document.id.toLowerCase() === draft.document.id.toLowerCase()))
        return failure('POST_ID_EXISTS', 'Document ID is already reserved');
      if (owner(state, draft.metadata.slug)) return failure('SLUG_EXISTS', 'Slug is already reserved');
      state.entries.push({draft, head: emptyHead(), history: [], recovery: [], aliases: []});
      return success(draft);
    });
  }

  async readDraft(id: string): Promise<Result<PostRecordV2>> {
    return this.inspect(id, entry => success(entry.draft));
  }

  async listDrafts(): Promise<Result<PostRecordV2[]>> {
    return this.store.read(state => success(state.entries.map(entry => entry.draft)));
  }

  async compareAndSwap(next: PostRecordV2, expectedRevision: number): Promise<Result<PostRecordV2>> {
    const checked = validatePostRecordV2(next);
    if (!checked.ok) return checked;
    return this.change(checked.value.document.id, entry => {
      const prepared = preparePostRevisionV2(entry.draft, checked.value, expectedRevision);
      if (!prepared.ok) return prepared;
      entry.draft = prepared.value.record;
      return success(entry.draft);
    });
  }

  async renameSlug(id: string, slug: string, expectedRevision: number, updatedAt: string): Promise<Result<PostRecordV2>> {
    if (!portableSlug(slug)) return failure('INVALID_PORTABLE_SLUG', 'Invalid portable slug');
    return this.change(id, (entry, entries) => {
      const old = entry.draft;
      const conflict = owner({version: 1, entries}, slug);
      if (conflict && conflict !== entry) return failure('SLUG_EXISTS', 'Slug is already reserved');
      if (old.metadata.revision !== expectedRevision) return failure('REVISION_CONFLICT', 'Draft revision changed');
      if (old.metadata.slug === slug) return success(old);
      const candidate = validatePostRecordV2({
        document: old.document,
        metadata: {...old.metadata, slug, revision: old.metadata.revision + 1, updatedAt},
      });
      if (!candidate.ok) return candidate;
      if (Date.parse(updatedAt) < Date.parse(old.metadata.updatedAt))
        return failure('UPDATED_AT_REGRESSION', 'Update timestamp cannot move backwards');
      entry.aliases = [...new Set([...entry.aliases, old.metadata.slug])].filter(alias => alias !== slug);
      entry.draft = candidate.value;
      return success(entry.draft);
    });
  }

  async deleteDraft(id: string, expectedRevision: number): Promise<Result<true>> {
    return this.change(id, (entry, entries) => {
      if (entry.draft.metadata.revision !== expectedRevision)
        return failure('REVISION_CONFLICT', 'Draft revision changed');
      if (entry.head.snapshotId !== null)
        return failure('POST_IS_PUBLIC', 'Unpublish this post before deleting it');
      entries.splice(entries.indexOf(entry), 1);
      return success(true as const);
    });
  }

  async backup(id: string) {
    return this.inspect(id, entry => createPostBackupV2(entry.draft));
  }

  async restoreBackup(id: string, backup: unknown, expectedRevision: number): Promise<Result<PostRecordV2>> {
    const current = await this.readDraft(id);
    return current.ok ? restorePostBackupV2(this, backup, current.value, expectedRevision) : current;
  }

  async inspect<T>(id: string, read: (entry: Entry, entries: Entry[]) => Result<T>): Promise<Result<T>> {
    return this.withEntry(id, read, false);
  }

  async change<T>(id: string, write: (entry: Entry, entries: Entry[]) => Result<T>): Promise<Result<T>> {
    return this.withEntry(id, write, true);
  }

  async inspectAll<T>(read: (entries: Entry[]) => Result<T>): Promise<Result<T>> {
    return this.store.read(state => read(state.entries));
  }

  private async withEntry<T>(id: string, operation: (entry: Entry, entries: Entry[]) => Result<T>, write: boolean) {
    if (!portableIdentifier(id)) return failure('INVALID_POST_ID', 'Invalid post ID');
    const apply = (state: State) => {
      const entry = state.entries.find(item => item.draft.document.id === id);
      return entry ? operation(entry, state.entries) : failure('POST_NOT_FOUND', 'Post not found');
    };
    return write ? this.store.write(apply) : this.store.read(apply);
  }
}
