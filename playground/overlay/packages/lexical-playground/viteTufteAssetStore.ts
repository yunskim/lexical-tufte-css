import {createHash, randomUUID} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {link, mkdir, rm, writeFile} from 'node:fs/promises';
import type {IncomingMessage, ServerResponse} from 'node:http';
import {join} from 'node:path';
import type {Plugin} from 'vite';

import {
  IMAGE_UPLOAD_EXTENSIONS,
  IMAGE_UPLOAD_LIMIT,
  validateImageUpload,
} from '../../../lexical-tufte-css/packages/editor-ports/src/imageUpload.ts';

const assetPath = '/tufte-assets/';
const uploadPath = '/__tufte-assets/upload';

function respond(response: ServerResponse, status: number, message: object) {
  response.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(message));
}

async function store(
  directory: string,
  request: IncomingMessage,
  response: ServerResponse,
) {
  const declared = Number(request.headers['content-length']);
  if (
    !Number.isSafeInteger(declared) ||
    declared < 12 ||
    declared > IMAGE_UPLOAD_LIMIT
  ) {
    respond(response, 413, {
      error: 'Use a nonempty image no larger than 10 MiB.',
    });
    return;
  }
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > declared) {
      request.destroy();
      return;
    }
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks, size);
  let mimeType;
  try {
    mimeType = validateImageUpload(
      request.headers['content-type'] ?? '',
      size,
      bytes.subarray(0, 12),
    );
  } catch (error) {
    respond(response, 415, {error: (error as Error).message});
    return;
  }
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const filename = sha256 + '.' + IMAGE_UPLOAD_EXTENSIONS[mimeType];
  const temporary = join(directory, randomUUID() + '.tmp');
  await mkdir(directory, {recursive: true});
  try {
    await writeFile(temporary, bytes, {flag: 'wx'});
    try {
      await link(temporary, join(directory, filename));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
  } finally {
    await rm(temporary, {force: true});
  }
  respond(response, 201, {
    id: 'upload-' + sha256,
    src: assetPath + filename,
    mimeType,
    byteLength: size,
    sha256,
  });
}

async function serve(
  directory: string,
  filename: string,
  response: ServerResponse,
) {
  const extension = filename.split('.').at(-1);
  const mimeType = Object.entries(IMAGE_UPLOAD_EXTENSIONS).find(
    ([, ext]) => ext === extension,
  )?.[0];
  if (!mimeType || !/^[a-f0-9]{64}\.(?:png|jpg|gif|webp)$/.test(filename)) {
    respond(response, 404, {error: 'Image not found.'});
    return;
  }
  const stream = createReadStream(join(directory, filename));
  stream.once('open', () => {
    response.writeHead(200, {
      'Content-Type': mimeType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
    stream.pipe(response);
  });
  stream.once('error', () => {
    if (!response.headersSent)
      respond(response, 404, {error: 'Image not found.'});
    else response.destroy();
  });
  response.once('close', () => stream.destroy());
}

export function viteTufteAssetStore(directory: string): Plugin {
  return {
    name: 'tufte-local-asset-store',
    configureServer(server) {
      // The development store is available only on a loopback-bound server.
      const boundHost = server.config.server.host;
      if (!['127.0.0.1', 'localhost', '::1'].includes(String(boundHost)))
        return;
      server.middlewares.use((request, response, next) => {
        const path = request.url ?? '';
        if (path !== uploadPath && !path.startsWith(assetPath)) return next();
        const host = request.headers.host;
        if (
          !host ||
          !/^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/.test(host)
        ) {
          respond(response, 403, {
            error: 'This store is available on the local Playground.',
          });
          return;
        }
        if (
          path === uploadPath &&
          request.method === 'POST' &&
          request.headers.origin === 'http://' + host
        ) {
          void store(directory, request, response).catch(() => {
            if (!response.headersSent && !response.destroyed)
              respond(response, 500, {
                error: 'The local image could not be stored.',
              });
          });
          return;
        }
        if (path.startsWith(assetPath) && request.method === 'GET') {
          void serve(directory, path.slice(assetPath.length), response);
          return;
        }
        respond(response, 403, {
          error: 'The asset request is outside its allowed origin or method.',
        });
      });
    },
  };
}
