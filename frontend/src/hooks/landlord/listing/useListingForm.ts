import { useEffect, useRef, useState } from 'react';
import { usePhotoUpload } from '@/hooks/photos/usePhotoUpload';
import { PropertyLandlordUpdateDto } from '@/lib/properties/for-landlord/api';
import {
  fieldValidationSchemas,
  validateField,
} from '@/validation/listingValidation';

type FieldValue = string | number | boolean;
type ValidatedField = keyof typeof fieldValidationSchemas;

interface Coordinates {
  lat: number;
  lng: number;
}

const VALIDATED_FIELDS: ValidatedField[] = [
  'title',
  'price',
  'city',
  'country',
];

const VALIDATED_FEATURES: ValidatedField[] = [
  'bedrooms',
  'bathrooms',
  'area',
  'parkingSpaces',
  'yearBuilt',
];

const scrollToFirstError = () => {
  document
    .querySelector('[data-error="true"]')
    ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

export const toSubmitData = <FormData extends PropertyLandlordUpdateDto>(
  formData: FormData
) => ({
  ...formData,
  price: Number(formData.price),
  photos: formData.photos?.filter((photo) => photo.trim() !== '') || [],
});

// Existing photos keep their positions, because validation errors point to them.
const fillEmptyPhotos = (photos: string[], urls: string[]): string[] => {
  const remainingUrls = [...urls];
  const filledPhotos = photos.map((photo) =>
    photo.trim() ? photo : (remainingUrls.shift() ?? photo)
  );

  return [...filledPhotos, ...remainingUrls];
};

// Empty photo fields are not submitted, so photo errors use shifted indexes.
const toFormErrors = (
  errors: Record<string, string>,
  photos: string[] = []
): Record<string, string> => {
  const submittedIndexes = photos.flatMap((photo, index) =>
    photo.trim() ? [index] : []
  );

  return Object.fromEntries(
    Object.entries(errors).map(([field, message]) => [
      field.replace(
        /^photos\.(\d+)$/,
        (_, index) => `photos.${submittedIndexes[Number(index)]}`
      ),
      message,
    ])
  );
};

export const useListingForm = <FormData extends PropertyLandlordUpdateDto>(
  initialFormData: FormData
) => {
  const [formData, setFormData] = useState(initialFormData);
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});
  const shouldScrollRef = useRef(false);

  useEffect(() => {
    if (!shouldScrollRef.current) return;

    shouldScrollRef.current = false;
    scrollToFirstError();
  }, [validationErrors]);

  const clearErrors = (...fields: string[]) => {
    setValidationErrors((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(([field]) => !fields.includes(field))
      )
    );
  };

  const revalidateField = (
    errorKey: string,
    field: ValidatedField | undefined,
    value: FieldValue | undefined
  ) => {
    clearErrors(errorKey);

    if (!field || value === undefined || typeof value === 'boolean') {
      return;
    }

    const { isValid, error } = validateField(field, value);

    if (!isValid) {
      setValidationErrors((prev) => ({
        ...prev,
        [errorKey]: error || 'Invalid value',
      }));
    }
  };

  const handleChange = (field: string, value: FieldValue) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    revalidateField(
      field,
      VALIDATED_FIELDS.find((validated) => validated === field),
      value
    );
  };

  const handleCity = (city: string, coords?: Coordinates) => {
    setFormData((prev) => ({
      ...prev,
      city,
      latitude: coords?.lat,
      longitude: coords?.lng,
    }));
    clearErrors('city');
  };

  const handleFeature = (field: string, value: FieldValue | undefined) => {
    setFormData((prev) => ({
      ...prev,
      features: { ...prev.features, [field]: value },
    }));
    revalidateField(
      `features.${field}`,
      VALIDATED_FEATURES.find((validated) => validated === field),
      value
    );
  };

  const handlePhoto = (index: number, value: string) => {
    setFormData((prev) => {
      const photos = [...(prev.photos || [])];
      photos[index] = value;
      return { ...prev, photos };
    });
    revalidateField(
      `photos.${index}`,
      value.trim() ? 'photoUrl' : undefined,
      value
    );
  };

  const addPhoto = () => {
    setFormData((prev) => ({ ...prev, photos: [...(prev.photos || []), ''] }));
  };

  const removePhoto = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      photos: prev.photos?.filter((_, i) => i !== index) || [],
    }));
  };

  const { isUploadingPhotos, photoUploadErrors, uploadPhotos } = usePhotoUpload(
    (urls) =>
      setFormData((prev) => ({
        ...prev,
        photos: fillEmptyPhotos(prev.photos || [], urls),
      }))
  );

  const showValidationErrors = (errors: Record<string, string>) => {
    shouldScrollRef.current = true;
    setValidationErrors(toFormErrors(errors, formData.photos));
  };

  const getSubmitData = () => toSubmitData(formData);

  return {
    formData,
    setFormData,
    validationErrors,
    clearErrors,
    showValidationErrors,
    getSubmitData,
    isUploadingPhotos,
    photoUploadErrors,
    handlers: {
      handleChange,
      handleCity,
      handleFeature,
      handlePhoto,
      addPhoto,
      removePhoto,
      uploadPhotos,
    },
  };
};
