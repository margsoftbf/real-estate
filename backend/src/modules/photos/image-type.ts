export interface ImageType {
  extension: string;
  mimeType: string;
}

const JPEG_SIGNATURE = Buffer.from('ffd8ff', 'hex');
const PNG_SIGNATURE = Buffer.from('89504e470d0a1a0a', 'hex');

const isWebp = (content: Buffer): boolean =>
  content.toString('latin1', 0, 4) === 'RIFF' &&
  content.toString('latin1', 8, 12) === 'WEBP';

// The content decides, because the client can send any name and MIME type.
export const detectImageType = (content: Buffer): ImageType | null => {
  if (content.subarray(0, 3).equals(JPEG_SIGNATURE)) {
    return { extension: 'jpg', mimeType: 'image/jpeg' };
  }

  if (content.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return { extension: 'png', mimeType: 'image/png' };
  }

  if (isWebp(content)) {
    return { extension: 'webp', mimeType: 'image/webp' };
  }

  return null;
};
