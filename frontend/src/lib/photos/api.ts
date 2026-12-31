import { BaseApiClient } from '@/lib/base-api';

interface PhotoDto {
  url: string;
}

class PhotosApi extends BaseApiClient {
  async upload(file: File): Promise<PhotoDto> {
    const body = new FormData();
    body.append('photo', file);

    return this.request('/landlord/photos', { method: 'POST', body });
  }
}

export const photosApi = new PhotosApi();
