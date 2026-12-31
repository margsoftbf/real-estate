import { mkdir, writeFile } from 'node:fs/promises';
import { SupabaseClient } from '@supabase/supabase-js';

export interface Photo {
  name: string;
  mimeType: string;
  content: Buffer;
}

export abstract class PhotoStorage {
  /** Returns the public URL of the saved photo. */
  abstract save(photo: Photo): Promise<string>;
}

export class DiskPhotoStorage extends PhotoStorage {
  constructor(
    private readonly directory: string,
    private readonly publicUrl: string,
  ) {
    super();
  }

  async save({ name, content }: Photo): Promise<string> {
    await mkdir(this.directory, { recursive: true });
    await writeFile(`${this.directory}/${name}`, content);

    return `${this.publicUrl}/${name}`;
  }
}

export class SupabasePhotoStorage extends PhotoStorage {
  constructor(
    private readonly client: SupabaseClient,
    private readonly bucketName: string,
  ) {
    super();
  }

  async save({ name, mimeType, content }: Photo): Promise<string> {
    const bucket = this.client.storage.from(this.bucketName);
    const { error } = await bucket.upload(name, content, {
      contentType: mimeType,
    });

    if (error) {
      throw error;
    }

    return bucket.getPublicUrl(name).data.publicUrl;
  }
}
