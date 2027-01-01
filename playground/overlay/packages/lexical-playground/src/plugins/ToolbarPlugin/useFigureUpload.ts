import {embeddedBlog,staticDemo} from '../blogWriter';
import {
  IMAGE_UPLOAD_EXTENSIONS,
  IMAGE_UPLOAD_LIMIT,
  validateImageUpload,
  type AssetStore,
  type StoredImageAsset,
} from '@lexical-tufte/editor-ports';
import {useEffect, useRef, useState} from 'react';

const store: AssetStore = {
  upload(file, {signal, onProgress}) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const abort = () => xhr.abort();
      const cleanup = () => signal.removeEventListener('abort', abort);
      signal.throwIfAborted();
      xhr.open('POST', embeddedBlog?'/admin/upload':'/__tufte-assets/upload');
      xhr.responseType = 'json';
      xhr.setRequestHeader('Content-Type', file.type);
      xhr.upload.onprogress = (event) =>
        onProgress(event.loaded, event.total || file.size);
      xhr.onloadend = cleanup;
      xhr.onabort = () =>
        reject(new DOMException('Upload canceled.', 'AbortError'));
      xhr.onerror = () =>
        reject(new Error('The upload connection failed. Try again.'));
      xhr.onload = () => {
        const asset: StoredImageAsset | null = embeddedBlog?xhr.response?.value:xhr.response;
        const extension =
          IMAGE_UPLOAD_EXTENSIONS[file.type as StoredImageAsset['mimeType']];
        if (
          xhr.status !== (embeddedBlog?200:201) ||
          !asset ||
          !/^[0-9a-f]{64}$/.test(asset.sha256) ||
          asset.mimeType !== file.type ||
          asset.byteLength !== file.size ||
          asset.id !== 'upload-' + asset.sha256 ||
          asset.src !== (embeddedBlog?'/assets/':'/tufte-assets/') + asset.sha256 + '.' + extension
        ) {
          reject(
            new Error(
              xhr.response?.error ??
                'The local asset store did not return a valid image. Try again.',
            ),
          );
        } else {
          resolve(asset);
        }
      };
      signal.addEventListener('abort', abort, {once: true});
      xhr.send(file);
    });
  },
};

export function useFigureUpload() {
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState('');
  const [asset, setAsset] = useState<StoredImageAsset>();
  const [progress, setProgress] = useState<number>();
  const [notice, setNotice] = useState('');
  const pending = useRef<AbortController | undefined>(undefined);

  useEffect(() => {
    if (
      !file ||
      file.size > IMAGE_UPLOAD_LIMIT ||
      !Object.hasOwn(IMAGE_UPLOAD_EXTENSIONS, file.type)
    ) {
      setPreview('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(
    () => () => {
      const request = pending.current;
      pending.current = undefined;
      request?.abort();
    },
    [],
  );

  function choose(next?: File) {
    pending.current?.abort();
    pending.current = undefined;
    setFile(next);
    setAsset(undefined);
    setNotice('');
    setProgress(undefined);
  }

  async function upload() {
    if (!file || pending.current) return;
    if(staticDemo){setNotice('File uploads require the installed blog.');return;}
    const request = new AbortController();
    pending.current = request;
    setNotice('');
    setProgress(0);
    try {
      if (file.size > IMAGE_UPLOAD_LIMIT)
        throw new Error('Use an image no larger than 10 MiB.');
      const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      validateImageUpload(file.type, file.size, header);
      const result = await store.upload(file, {
        signal: request.signal,
        onProgress(sent, total) {
          if (pending.current === request && total > 0)
            setProgress(Math.min(100, Math.round((sent / total) * 100)));
        },
      });
      if (pending.current === request) {
        setAsset(result);
        setNotice('Image uploaded.');
      }
    } catch (error) {
      if (pending.current === request)
        setNotice(error instanceof Error ? error.message : String(error));
    } finally {
      if (pending.current === request) {
        pending.current = undefined;
        setProgress(undefined);
      }
    }
  }

  return {
    file,
    preview,
    asset,
    progress,
    notice,
    choose,
    upload,
    cancel: () => pending.current?.abort(),
  };
}
