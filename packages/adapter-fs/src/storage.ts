import {createHash, randomUUID} from 'node:crypto';
import {constants} from 'node:fs';
import {lstat, mkdir, open, realpath, rename, rm, rmdir} from 'node:fs/promises';
import {basename, dirname, join, resolve} from 'node:path';
import {setTimeout} from 'node:timers/promises';
import type {Result} from '@lexical-tufte/document';

export const success = <T>(value: T): Result<T> => ({ok: true, value, diagnostics: []});

export function failure(code: string, message: string, path = '$.storage'): Result<never> {
  return {ok: false, diagnostics: [{code, path, message}]};
}

export function errorCode(error: unknown): string | undefined {
  return (error as NodeJS.ErrnoException | null)?.code;
}

export function sha256(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

export async function trustedDirectory(path: string): Promise<string> {
  const absolute = resolve(path);
  await mkdir(absolute, {recursive: true, mode: 0o700});
  if (!(await lstat(absolute)).isDirectory()) throw Error('Expected an owned directory');
  return realpath(absolute);
}

export async function readRegularFile(path: string, limit: number): Promise<Buffer> {
  // Reject links even on platforms which do not expose O_NOFOLLOW. The parent is host-owned.
  const entry = await lstat(path);
  if (!entry.isFile()) throw Error('Expected a regular file');
  const file = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > limit) throw Error('Invalid file or size limit exceeded');
    const bytes = Buffer.alloc(stat.size + 1);
    let length = 0;
    while (length < bytes.length) {
      const read = await file.read(bytes, length, bytes.length - length, length);
      if (read.bytesRead === 0) break;
      length += read.bytesRead;
    }
    if (length !== stat.size) throw Error('File changed during read');
    return bytes.subarray(0, length);
  } finally {
    await file.close();
  }
}

/** Returns false if the replacement is visible but directory sync could not be confirmed. */
export async function replaceFile(path: string, bytes: Uint8Array): Promise<boolean> {
  const directory = dirname(path);
  const temporary = join(directory, '.' + basename(path) + '.' + randomUUID() + '.tmp');
  let owned = false;
  try {
    const file = await open(temporary, 'wx', 0o600);
    owned = true;
    try {
      await file.writeFile(bytes);
      await file.sync();
    } finally {
      await file.close();
    }
    await rename(temporary, path);
    owned = false;
  } finally {
    if (owned) await rm(temporary, {force: true});
  }
  try {
    const parent = await open(directory, 'r');
    try {
      await parent.sync();
    } finally {
      await parent.close();
    }
    return true;
  } catch {
    return false;
  }
}

export class AtomicStore<State> {
  constructor(
    private readonly directory: string,
    private readonly initial: () => State,
    private readonly check: (value: unknown) => value is State,
    private readonly limit = 64 * 1024 * 1024,
  ) {}

  private async readAt(directory: string): Promise<State> {
    let bytes: Buffer;
    try {
      bytes = await readRegularFile(join(directory, 'state.json'), this.limit);
    } catch (error) {
      if (errorCode(error) === 'ENOENT') return this.initial();
      throw error;
    }
    const stored = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes));
    if (!stored || typeof stored.body !== 'string' || sha256(stored.body) !== stored.checksum)
      throw Error('State checksum mismatch');
    const state: unknown = JSON.parse(stored.body);
    if (!this.check(state)) throw Error('Unrecognized state');
    return state;
  }

  async read<T>(select: (state: State) => Result<T>): Promise<Result<T>> {
    try {
      return select(await this.readAt(await trustedDirectory(this.directory)));
    } catch {
      return failure('FS_STORAGE_ERROR', 'Stored state could not be read or validated');
    }
  }

  async write<T>(change: (state: State) => Result<T>): Promise<Result<T>> {
    let lock: string | undefined;
    let result: Result<T>;
    try {
      const directory = await trustedDirectory(this.directory);
      const candidate = join(directory, '.write-lock');
      const deadline = performance.now() + 1500;
      for (;;) {
        try {
          await mkdir(candidate, {mode: 0o700});
          lock = candidate;
          break;
        } catch (error) {
          if (errorCode(error) !== 'EEXIST') throw error;
          if (performance.now() >= deadline)
            return failure('FS_STORAGE_BUSY', 'Store is locked. Reload state before retrying');
          await setTimeout(25);
        }
      }
      const state = await this.readAt(directory);
      result = change(state);
      if (result.ok) {
        const body = JSON.stringify(state);
        const bytes = Buffer.from(JSON.stringify({checksum: sha256(body), body}) + '\n');
        if (bytes.length > this.limit) {
          result = failure('FS_STORAGE_LIMIT', 'Repository has reached its storage limit');
        } else if (!await replaceFile(join(directory, 'state.json'), bytes)) {
          result.diagnostics.push({code: 'DIRECTORY_SYNC_UNCONFIRMED', path: '$.storage', message: 'Change is visible but directory sync could not be confirmed'});
        }
      }
    } catch {
      result = failure('FS_STORAGE_ERROR', 'Store write failed before replacing the committed state');
    }
    if (lock) {
      try {
        await rmdir(lock);
      } catch {
        result.diagnostics.push({code: 'FS_LOCK_CLEANUP_FAILED', path: '$.storage', message: 'The storage lock could not be removed'});
      }
    }
    return result;
  }
}

export function portableIdentifier(value: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(value) &&
    !/^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])$/i.test(value);
}

export function portableSlug(value: string): boolean {
  return typeof value === 'string' && value === value.normalize('NFC') &&
    Buffer.byteLength(value) <= 160 && /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(value) &&
    !/^(?:con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])$/i.test(value);
}
