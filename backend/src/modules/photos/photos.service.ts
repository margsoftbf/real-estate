import { randomUUID } from 'node:crypto';
import { Injectable, UnsupportedMediaTypeException } from '@nestjs/common';
import { ExceptionConstants } from '../../exceptions';
import { detectImageType } from './image-type';
import { PhotoStorage } from './photo-storage';
import { PhotoResponseDto } from './photo.response.dto';

@Injectable()
export class PhotosService {
  constructor(private readonly photoStorage: PhotoStorage) {}

  async upload(content: Buffer): Promise<PhotoResponseDto> {
    const imageType = detectImageType(content);

    if (!imageType) {
      throw new UnsupportedMediaTypeException(
        ExceptionConstants.PhotosErrors.unsupportedType,
      );
    }

    const url = await this.photoStorage.save({
      name: `${randomUUID()}.${imageType.extension}`,
      mimeType: imageType.mimeType,
      content,
    });

    return { url };
  }
}
