export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export const MAX_FILE_SIZE = 10 * 1024 * 1024;

const EXTENSION_TO_MIME: Record<string, AllowedMimeType> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

export function mimeFromExtension(filename: string): AllowedMimeType | null {
  const ext = filename.toLowerCase().split('.').pop() ?? '';
  return Object.hasOwn(EXTENSION_TO_MIME, ext) ? EXTENSION_TO_MIME[ext] : null;
}

export function matchesMagic(bytes: Uint8Array, mime: AllowedMimeType): boolean {
  const header = String.fromCharCode(...bytes.subarray(0, 12));
  switch (mime) {
    case 'image/jpeg': return header.startsWith('\xff\xd8\xff');
    case 'image/png': return header.startsWith('\x89PNG\r\n\x1a\n');
    case 'image/webp': return header.startsWith('RIFF') && header.startsWith('WEBP', 8);
    case 'image/gif': return header.startsWith('GIF87a') || header.startsWith('GIF89a');
    default: return false;
  }
}

export async function validateImageUpload(file: File): Promise<{ buffer: ArrayBuffer; mime: AllowedMimeType }> {
  const mime = mimeFromExtension(file.name);
  if (!mime || (file.type && file.type !== mime)) {
    throw new Error('Only JPG, PNG, WebP, and GIF images are allowed');
  }
  if (file.size > MAX_FILE_SIZE) throw new Error('Image too large');
  const buffer = await file.arrayBuffer();
  if (!matchesMagic(new Uint8Array(buffer), mime)) {
    throw new Error('File content does not match the image type');
  }
  return { buffer, mime };
}
