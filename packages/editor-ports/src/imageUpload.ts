export const IMAGE_UPLOAD_LIMIT = 10 * 1024 * 1024;

export const IMAGE_UPLOAD_EXTENSIONS = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
} as const;

export type UploadImageType = keyof typeof IMAGE_UPLOAD_EXTENSIONS;

export type StoredImageAsset = {
  id: string;
  src: string;
  mimeType: UploadImageType;
  sha256: string;
  byteLength: number;
};

/** The host owns authentication, durable URLs and retention of published assets. */
export interface AssetStore {
  upload(
    file: File,
    options: {
      signal: AbortSignal;
      onProgress: (sent: number, total: number) => void;
    },
  ): Promise<StoredImageAsset>;
}

function hasBytes(
  header: Uint8Array,
  bytes: readonly number[],
  offset = 0,
): boolean {
  return bytes.every((byte, index) => header[index + offset] === byte);
}

export function validateImageUpload(
  mimeType: string,
  byteLength: number,
  header: Uint8Array,
): UploadImageType {
  if (
    !Number.isSafeInteger(byteLength) ||
    byteLength < 12 ||
    byteLength > IMAGE_UPLOAD_LIMIT
  ) {
    throw new Error('Use a nonempty image no larger than 10 MiB.');
  }
  const formats: [UploadImageType, boolean][] = [
    ['image/png', hasBytes(header, [137, 80, 78, 71, 13, 10, 26, 10])],
    ['image/jpeg', hasBytes(header, [255, 216, 255])],
    [
      'image/gif',
      hasBytes(header, [71, 73, 70, 56, 55, 97]) ||
        hasBytes(header, [71, 73, 70, 56, 57, 97]),
    ],
    [
      'image/webp',
      hasBytes(header, [82, 73, 70, 70]) &&
        hasBytes(header, [87, 69, 66, 80], 8),
    ],
  ];
  const detected = formats.find(([, matches]) => matches)?.[0];
  if (!detected || detected !== mimeType) {
    throw new Error(
      'Use a PNG, JPEG, GIF or WebP image with a matching file type. SVG uploads are disabled.',
    );
  }
  return detected;
}
