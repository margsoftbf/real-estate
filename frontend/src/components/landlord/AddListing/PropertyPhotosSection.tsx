import React, { useRef } from 'react';
import EditableInput from '@/components/common/EditableInput';
import PropertyImage from '@/components/shared/PropertyImage';
import Button from '@/components/ui/Button/Button';
import { PHOTO_MIME_TYPES } from '@/validation/photoValidation';

interface PropertyPhotosSectionProps {
  photos: string[];
  validationErrors: Record<string, string>;
  onPhotoChange: (index: number, value: string) => void;
  onAddPhoto: () => void;
  onRemovePhoto: (index: number) => void;
  isUploading: boolean;
  uploadErrors: string[];
  onUploadPhotos: (files: File[]) => void;
}

const canPreview = (photo: string): boolean =>
  /^https?:/.test(photo) && URL.canParse(photo);

const PropertyPhotosSection: React.FC<PropertyPhotosSectionProps> = ({
  photos,
  validationErrors,
  onPhotoChange,
  onAddPhoto,
  onRemovePhoto,
  isUploading,
  uploadErrors,
  onUploadPhotos,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const errors = validationErrors.photos
    ? [validationErrors.photos, ...uploadErrors]
    : uploadErrors;

  const handleFilesChange = ({
    target,
  }: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(target.files ?? []);
    // Without the reset, choosing the same file again fires no change event.
    target.value = '';

    if (files.length > 0) {
      onUploadPhotos(files);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6">
      <h2 className="text-xl font-semibold mb-6">Property Photos</h2>
      <div className="space-y-4">
        {photos?.map((photo, index) => (
          <div key={index} className="flex gap-3 items-end">
            {canPreview(photo) && (
              <div className="relative w-12 h-12 shrink-0 mb-1 bg-gray-100 rounded-md overflow-hidden">
                <PropertyImage
                  src={photo}
                  alt={`Photo ${index + 1} preview`}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <EditableInput
                fieldName={`photo-${index}`}
                label={`Photo ${index + 1} URL`}
                placeholder="https://example.com/photo.jpg"
                type="url"
                value={photo}
                onChange={(e) => onPhotoChange(index, e.target.value)}
                error={validationErrors[`photos.${index}`]}
              />
            </div>
            {photos.length > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRemovePhoto(index)}
                className="mb-1"
              >
                Remove
              </Button>
            )}
          </div>
        ))}

        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAddPhoto}
          >
            Add Another Photo
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isUploading}
            aria-describedby="photo-requirements"
            onClick={() => fileInputRef.current?.click()}
          >
            Upload Photos
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={PHOTO_MIME_TYPES.join(',')}
            aria-label="Photo files"
            onChange={handleFilesChange}
            className="hidden"
          />
        </div>
        <p id="photo-requirements" className="text-sm text-gray-500">
          JPEG, PNG or WebP, up to 4 MB each.
        </p>

        <p role="status" className="text-sm text-gray-600 empty:hidden">
          {isUploading && 'Uploading photos...'}
        </p>

        {errors.length > 0 && (
          <ul
            role="alert"
            data-error="true"
            className="space-y-1 text-sm text-red-600 break-words"
          >
            {errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default PropertyPhotosSection;
