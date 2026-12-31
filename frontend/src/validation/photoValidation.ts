export const PHOTO_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

export const findPhotoFileError = ({ type, size }: File): string | null => {
  if (!PHOTO_MIME_TYPES.includes(type)) {
    return 'Only JPEG, PNG and WebP photos are allowed';
  }

  if (size > MAX_PHOTO_BYTES) {
    return 'The photo is larger than 4 MB';
  }

  return null;
};
