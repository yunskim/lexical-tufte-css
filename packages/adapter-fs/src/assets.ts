import {join} from 'node:path';
import {IMAGE_UPLOAD_EXTENSIONS,IMAGE_UPLOAD_LIMIT,validateImageUpload,
  type AssetStore,type StoredImageAsset,type UploadImageType} from '@lexical-tufte/editor-ports';
import {errorCode,readRegularFile,replaceFile,sha256,trustedDirectory} from './storage.js';

const assetName = /^([a-f0-9]{64})\.(png|jpg|gif|webp)$/;

/** Immutable local image files. The HTTP host controls publication and authorization. */
export class FileAssetStore implements AssetStore {
  constructor(private readonly directory: string) {}

  async upload(file: File, options: Parameters<AssetStore['upload']>[1]): Promise<StoredImageAsset> {
    options.signal.throwIfAborted();
    if (file.size > IMAGE_UPLOAD_LIMIT) throw Error('Image exceeds size limit');
    const bytes = Buffer.from(await file.arrayBuffer());
    const mimeType = validateImageUpload(file.type, bytes.length, bytes.subarray(0, 12));
    const checksum = sha256(bytes);
    const name = checksum + '.' + IMAGE_UPLOAD_EXTENSIONS[mimeType];
    const filePath = join(await trustedDirectory(this.directory), name);
    options.signal.throwIfAborted();
    try {
      if (sha256(await readRegularFile(filePath, IMAGE_UPLOAD_LIMIT)) !== checksum)
        throw Error('Stored asset checksum mismatch');
    } catch (error) {
      if (errorCode(error) !== 'ENOENT') throw error;
      // Equivalent concurrent uploads write identical bytes at the same address.
      await replaceFile(filePath, bytes);
    }
    options.onProgress(bytes.length, bytes.length);
    return {id: 'upload-' + checksum, src: '/assets/' + name, mimeType, sha256: checksum, byteLength: bytes.length};
  }

  async read(name: string): Promise<{bytes: Buffer; mimeType: UploadImageType} | null> {
    const match = assetName.exec(name);
    if (!match) return null;
    const mimeType = (Object.keys(IMAGE_UPLOAD_EXTENSIONS) as UploadImageType[])
      .find(type => IMAGE_UPLOAD_EXTENSIONS[type] === match[2]);
    if (!mimeType) return null;
    try {
      const bytes = await readRegularFile(join(await trustedDirectory(this.directory), name), IMAGE_UPLOAD_LIMIT);
      if (sha256(bytes) !== match[1]) return null;
      validateImageUpload(mimeType, bytes.length, bytes.subarray(0, 12));
      return {bytes, mimeType};
    } catch {
      return null;
    }
  }
}
