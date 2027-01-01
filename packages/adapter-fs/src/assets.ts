import {join} from 'node:path';
import {IMAGE_UPLOAD_EXTENSIONS,IMAGE_UPLOAD_LIMIT,validateImageUpload,
  type AssetStore,type StoredImageAsset} from '@lexical-tufte/editor-ports';
import {errorCode,readRegularFile,replaceFile,sha256,trustedDirectory} from './storage.js';

const extensions = {...IMAGE_UPLOAD_EXTENSIONS,'application/pdf':'pdf','video/mp4':'mp4','video/webm':'webm'} as const;
type Mime = keyof typeof extensions;
export function assetMime(extension:string){
  return (Object.keys(extensions) as Mime[]).find(type=>extensions[type]===extension);
}

function validate(type:string, bytes:Buffer):Mime {
  if(type==='application/pdf'){
    if(bytes.subarray(0,8).toString('latin1').match(/^%PDF-[12]\.\d/) && bytes.subarray(-1024).includes('%%EOF'))return type;
  }else if(type==='video/mp4'){
    const size=bytes.length>=16?bytes.readUInt32BE():0;
    if(size>=16 && size<=bytes.length && bytes.toString('latin1',4,8)==='ftyp' &&
      /isom|iso[2-9]|mp4[12]|avc1|M4V /.test(bytes.toString('latin1',8,size)) &&
      bytes.includes('moov') && bytes.includes('vide'))return type;
  }else if(type==='video/webm'){
    if(bytes.length>=4 && bytes.readUInt32BE()===0x1a45dfa3 && bytes.subarray(0,256).includes('webm') &&
      ['V_VP8','V_VP9','V_AV1'].some(codec=>bytes.includes(codec)))return type;
  }else return validateImageUpload(type,bytes.length,bytes.subarray(0,12));
  throw Error('Invalid file format');
}

const assetName = /^([a-f0-9]{64})\.(png|jpg|gif|webp|pdf|mp4|webm)$/;

/** Immutable local files. The HTTP host controls publication and authorization. */
export class FileAssetStore implements AssetStore {
  constructor(private readonly directory: string) {}

  async upload(file: File, options: Parameters<AssetStore['upload']>[1]): Promise<StoredImageAsset> {
    return this.store(file,options,(type,bytes)=>validateImageUpload(type,bytes.length,bytes.subarray(0,12)));
  }

  async uploadAsset(file:File,options:Parameters<AssetStore['upload']>[1]) {
    return this.store(file,options,validate);
  }

  private async store<T extends Mime>(file:File, options:Parameters<AssetStore['upload']>[1],
      check:(type:string,bytes:Buffer)=>T) {
    options.signal.throwIfAborted();
    if (file.size > IMAGE_UPLOAD_LIMIT) throw Error('File exceeds size limit');
    const bytes = Buffer.from(await file.arrayBuffer());
    const mimeType = check(file.type,bytes);
    const checksum = sha256(bytes);
    const name = checksum + '.' + extensions[mimeType];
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

  async read(name: string): Promise<{bytes: Buffer; mimeType: Mime} | null> {
    const match = assetName.exec(name);
    if (!match) return null;
    const mimeType = assetMime(match[2]!);
    if (!mimeType) return null;
    try {
      const bytes = await readRegularFile(join(await trustedDirectory(this.directory), name), IMAGE_UPLOAD_LIMIT);
      if (sha256(bytes) !== match[1]) return null;
      validate(mimeType,bytes);
      return {bytes, mimeType};
    } catch {
      return null;
    }
  }
}
