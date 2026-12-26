import type {EditorRecoveryStore, RecoverySlot} from '@lexical-tufte/blog';
import {isTimestamp} from '@lexical-tufte/document';
import type {FilePostRepository} from './repository.js';
import {failure, portableIdentifier, sha256, success} from './storage.js';

export class FileRecoveryStore implements EditorRecoveryStore {
  constructor(private readonly repository: FilePostRepository) {}

  async list(postId: string) {
    return this.repository.inspect(postId, entry => success(entry.recovery
      .map(({payload, ...metadata}) => metadata)
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt) || a.sessionId.localeCompare(b.sessionId))));
  }

  async read(postId: string, sessionId: string) {
    if (!portableIdentifier(sessionId)) return failure('INVALID_RECOVERY_INPUT', 'Invalid recovery session');
    return this.repository.inspect(postId, entry => {
      const slot = entry.recovery.find(item => item.sessionId === sessionId);
      if (slot && sha256(slot.payload) !== slot.checksum)
        return failure('RECOVERY_INTEGRITY_ERROR', 'Recovery checksum mismatch');
      return success(slot ?? null);
    });
  }

  async save(input: Omit<RecoverySlot, 'checksum'>, expectedSequence: number) {
    if (!input || !portableIdentifier(input.sessionId) || !Number.isSafeInteger(expectedSequence) ||
      expectedSequence < 0 || expectedSequence >= Number.MAX_SAFE_INTEGER ||
      input.sequence !== expectedSequence + 1 || !Number.isSafeInteger(input.baseRevision) || input.baseRevision < 0 ||
      !isTimestamp(input.savedAt) || typeof input.payload !== 'string' || Buffer.byteLength(input.payload) > 2_000_000)
      return failure('INVALID_RECOVERY_INPUT', 'Invalid recovery input');
    try { JSON.parse(input.payload); } catch { return failure('INVALID_RECOVERY_JSON', 'Recovery payload must be JSON'); }
    const {postId, sessionId, sequence, baseRevision, savedAt, payload} = input;
    const slot = {postId, sessionId, sequence, baseRevision, savedAt, payload, checksum: sha256(payload)};
    return this.repository.change(postId, entry => {
      const index = entry.recovery.findIndex(item => item.sessionId === sessionId);
      if ((entry.recovery[index]?.sequence ?? 0) !== expectedSequence)
        return failure('RECOVERY_CONFLICT', 'Recovery sequence changed');
      if (index < 0) entry.recovery.push(slot);
      else entry.recovery[index] = slot;
      return success(slot);
    });
  }

  async remove(postId: string, sessionId: string, expectedSequence: number) {
    if (!portableIdentifier(sessionId)) return failure('INVALID_RECOVERY_INPUT', 'Invalid recovery session');
    return this.repository.change(postId, entry => {
      const index = entry.recovery.findIndex(item => item.sessionId === sessionId);
      if (index < 0 || entry.recovery[index].sequence !== expectedSequence)
        return failure('RECOVERY_CONFLICT', 'Recovery is unavailable or changed');
      entry.recovery.splice(index, 1);
      return success(true);
    });
  }
}
