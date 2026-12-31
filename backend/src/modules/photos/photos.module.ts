import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';
import { UPLOADS_DIRECTORY, UPLOADS_PATH } from '../../config/uploads.config';
import {
  DiskPhotoStorage,
  PhotoStorage,
  SupabasePhotoStorage,
} from './photo-storage';
import { PhotosController } from './photos.controller';
import { PhotosService } from './photos.service';

const createPhotoStorage = (config: ConfigService): PhotoStorage => {
  const supabaseKey = config.get<string>('SUPABASE_SERVICE_ROLE_KEY');

  if (supabaseKey) {
    return new SupabasePhotoStorage(
      createClient(config.getOrThrow('SUPABASE_URL'), supabaseKey),
      config.get('SUPABASE_BUCKET', 'photos'),
    );
  }

  const apiUrl = config.get<string>(
    'API_URL',
    `http://localhost:${config.get('PORT', '3001')}`,
  );

  return new DiskPhotoStorage(UPLOADS_DIRECTORY, `${apiUrl}${UPLOADS_PATH}`);
};

@Module({
  controllers: [PhotosController],
  providers: [
    PhotosService,
    {
      provide: PhotoStorage,
      inject: [ConfigService],
      useFactory: createPhotoStorage,
    },
  ],
})
export class PhotosModule {}
