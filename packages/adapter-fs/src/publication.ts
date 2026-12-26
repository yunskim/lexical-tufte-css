import type {
  PublicationCommit, PublicationCommitResult, PublicationRestoreCommit,
  PublicationState, PublicationStore, PublicationUnpublishCommit, PublishedSnapshot,
} from '@lexical-tufte/blog';
import {publicationAssetSources} from '@lexical-tufte/blog';
import {isTimestamp, validatePostRecordV2, type Result} from '@lexical-tufte/document';
import {renderArticle, RENDER_PROFILE} from '@lexical-tufte/render';
import {type Entry, type FilePostRepository} from './repository.js';
import {failure, portableSlug, sha256, success} from './storage.js';

const hash = /^[a-f0-9]{64}$/;
const equal = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

function active(entry: Entry): Result<PublishedSnapshot> {
  const publication = entry.history.find(item => item.snapshotId === entry.head.snapshotId);
  return publication ? success(publication) : failure('NOT_PUBLISHED', 'No active publication');
}

function headAt(entry: Entry, generation: number): Result<PublicationState> {
  const head = entry.head;
  if (head.generation !== generation) return failure('PUBLICATION_CONFLICT', 'Publication generation changed');
  if (head.generation === Number.MAX_SAFE_INTEGER)
    return failure('PUBLICATION_GENERATION_EXHAUSTED', 'Publication generation exhausted');
  return success(head);
}

function validateSnapshot(command: PublicationCommit): Result<true> {
  const {snapshot, snapshotId, postId, expectedDraftRevision, expectedGeneration} = command;
  if (!hash.test(snapshotId) || !snapshot || snapshot.snapshotVersion !== 1 ||
    snapshot.rendererProfile !== RENDER_PROFILE || !isTimestamp(snapshot.publishedAt) ||
    !isTimestamp(snapshot.firstPublishedAt) || snapshot.generation !== expectedGeneration + 1 ||
    snapshot.publishedRevision !== expectedDraftRevision || sha256(JSON.stringify(snapshot)) !== snapshotId)
    return failure('INVALID_PUBLICATION_SNAPSHOT', 'Snapshot does not match commit');
  const post = validatePostRecordV2(snapshot.post);
  if (!post.ok) return post;
  if (post.value.document.id !== postId || post.value.metadata.revision !== expectedDraftRevision)
    return failure('INVALID_PUBLICATION_SNAPSHOT', 'Snapshot identity differs from draft');
  const {editorFormat, schemaVersion, ...document} = post.value.document;
  const rendered = renderArticle({...document, schemaVersion: 1});
  if (!rendered.ok) return rendered;
  if (rendered.html !== snapshot.html || !equal(snapshot.assets, document.assets) ||
    !equal(snapshot.assetSources, publicationAssetSources({...document, schemaVersion: 1})))
    return failure('INVALID_PUBLICATION_SNAPSHOT', 'Snapshot differs from the canonical publication');
  return success(true);
}

export type PublicPost = {slug: string; aliases: readonly string[]; publication: PublishedSnapshot};

export class FilePublicationStore implements PublicationStore {
  constructor(private readonly repository: FilePostRepository) {}

  async allowsSlugTransition(postId: string, previous: string, current: string): Promise<boolean> {
    const decision = await this.repository.inspect(postId,
      entry => success(entry.draft.metadata.slug === current && entry.aliases.includes(previous)));
    return decision.ok && decision.value;
  }

  readDraft(postId: string) {
    return this.repository.readDraft(postId);
  }

  readState(postId: string) {
    return this.repository.inspect(postId, entry => success(entry.head));
  }

  readSnapshot(snapshotId: string): Promise<Result<PublishedSnapshot>> {
    if (!hash.test(snapshotId)) return Promise.resolve(failure('INVALID_SNAPSHOT_ID', 'Invalid snapshot ID'));
    return this.repository.inspectAll(entries => {
      const found = entries.flatMap(entry => entry.history).find(item => item.snapshotId === snapshotId);
      return found ? success(found) : failure('SNAPSHOT_NOT_FOUND', 'Snapshot is unavailable');
    });
  }

  readPublic(postId: string) {
    return this.repository.inspect(postId, active);
  }

  listPublic(): Promise<Result<PublicPost[]>> {
    return this.repository.inspectAll(entries => success(entries.flatMap(entry => {
      const published = active(entry);
      return published.ok ? [{slug: entry.draft.metadata.slug, aliases: entry.aliases, publication: published.value}] : [];
    })));
  }

  resolveSlug(slug: string): Promise<Result<PublicPost>> {
    if (!portableSlug(slug)) return Promise.resolve(failure('POST_NOT_FOUND', 'Post not found'));
    return this.repository.inspectAll(entries => {
      const entry = entries.find(item => item.draft.metadata.slug === slug || item.aliases.includes(slug));
      if (!entry) return failure('POST_NOT_FOUND', 'Post not found');
      const published = active(entry);
      return published.ok ? success({slug: entry.draft.metadata.slug, aliases: entry.aliases, publication: published.value}) : published;
    });
  }

  async commitPublication(input: PublicationCommit): Promise<Result<PublicationCommitResult>> {
    const command = structuredClone(input);
    const checked = validateSnapshot(command);
    if (!checked.ok) return checked;
    return this.repository.change(command.postId, entry => {
      if (entry.draft.metadata.revision !== command.expectedDraftRevision ||
        !equal(entry.draft, command.expectedDraft) || !equal(entry.draft, command.snapshot.post))
        return failure('REVISION_CONFLICT', 'Draft changed before publication');
      const current = headAt(entry, command.expectedGeneration);
      if (!current.ok) return current;
      const {snapshot, snapshotId} = command;
      const first = current.value.firstPublishedAt ?? snapshot.publishedAt;
      if (snapshot.firstPublishedAt !== first || Date.parse(snapshot.publishedAt) < Date.parse(entry.draft.metadata.updatedAt) ||
        (current.value.publishedAt && Date.parse(snapshot.publishedAt) <= Date.parse(current.value.publishedAt)))
        return failure('INVALID_PUBLICATION_TIME', 'Publication timestamp conflicts with stored history');
      if (current.value.publishedRevision !== null && snapshot.publishedRevision < current.value.publishedRevision)
        return failure('REVISION_REGRESSION', 'Draft revision regressed');
      const publication = {snapshot, snapshotId};
      entry.history.push(publication);
      entry.head = {generation: snapshot.generation, snapshotId, lastSnapshotId: snapshotId,
        firstPublishedAt: first, publishedAt: snapshot.publishedAt, publishedRevision: snapshot.publishedRevision};
      return success({publication, state: entry.head});
    });
  }

  async restorePublication({postId, snapshotId, expectedGeneration}: PublicationRestoreCommit) {
    return this.repository.change(postId, entry => {
      const head = headAt(entry, expectedGeneration);
      if (!head.ok) return head;
      const found = entry.history.find(item => item.snapshotId === snapshotId);
      if (!found) return failure('SNAPSHOT_POST_MISMATCH', 'Snapshot does not belong to this post');
      if (found.snapshot.post.metadata.createdAt !== entry.draft.metadata.createdAt ||
        (found.snapshot.post.metadata.slug !== entry.draft.metadata.slug &&
          !entry.aliases.includes(found.snapshot.post.metadata.slug)))
        return failure('PUBLICATION_IDENTITY_MISMATCH', 'Snapshot identity differs from draft');
      if (entry.head.snapshotId === snapshotId) return success(entry.head);
      entry.head = {...head.value, generation: head.value.generation + 1, snapshotId,
        lastSnapshotId: snapshotId, publishedRevision: found.snapshot.publishedRevision};
      return success(entry.head);
    });
  }

  async unpublishPublication({postId, expectedGeneration}: PublicationUnpublishCommit) {
    return this.repository.change(postId, entry => {
      const head = headAt(entry, expectedGeneration);
      if (!head.ok) return head;
      if (!head.value.snapshotId) return failure('NOT_PUBLISHED', 'Post is already private');
      entry.head = {...head.value, generation: head.value.generation + 1, snapshotId: null};
      return success(entry.head);
    });
  }
}
