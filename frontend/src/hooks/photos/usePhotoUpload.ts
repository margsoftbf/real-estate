import { useState } from 'react';
import { photosApi } from '@/lib/photos/api';
import type { ApiError } from '@/types/api';
import { findPhotoFileError } from '@/validation/photoValidation';

type UploadResult = { url: string } | { error: string };

const uploadPhoto = async (file: File): Promise<UploadResult> => {
  const fileError = findPhotoFileError(file);

  if (fileError) {
    return { error: `${file.name}: ${fileError}` };
  }

  try {
    return await photosApi.upload(file);
  } catch (error) {
    return { error: `${file.name}: ${(error as ApiError).message}` };
  }
};

export const usePhotoUpload = (onUploaded: (urls: string[]) => void) => {
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [photoUploadErrors, setPhotoUploadErrors] = useState<string[]>([]);

  const uploadPhotos = async (files: File[]) => {
    setPhotoUploadErrors([]);
    setIsUploadingPhotos(true);

    const results = await Promise.all(files.map(uploadPhoto));

    onUploaded(
      results.flatMap((result) => ('url' in result ? [result.url] : []))
    );
    setPhotoUploadErrors(
      results.flatMap((result) => ('error' in result ? [result.error] : []))
    );
    setIsUploadingPhotos(false);
  };

  return { isUploadingPhotos, photoUploadErrors, uploadPhotos };
};
