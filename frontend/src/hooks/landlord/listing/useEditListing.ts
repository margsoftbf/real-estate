import { useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/contexts/ToastContext';
import {
  propertiesLandlordApi,
  PropertyLandlordUpdateDto,
  PropertyLandlordUpdateRequest,
  PropertyLandlordDto,
} from '@/lib/properties/for-landlord/api';
import type { ApiError } from '@/types/api';
import { PropertyType } from '@/types/properties/public-types';
import { validateUpdateListing } from '@/validation/listingValidation';
import { propertyQueryKeys } from '@/lib/properties/query-keys';
import { toSubmitData, useListingForm } from './useListingForm';
import { formatPrice } from '@/utils/formatPrice';

const initialFormData: PropertyLandlordUpdateDto = {
  type: PropertyType.RENT,
  price: 0,
  city: '',
  country: '',
  latitude: undefined,
  longitude: undefined,
  title: '',
  description: '',
  photos: [''],
  features: {},
  isPopular: false,
  isActive: true,
};

const BLOCKED_ERROR_CODE = 50_008;
const RENTED_ERROR_CODE = 50_009;

interface LoadedListing {
  slug: string;
  data: PropertyLandlordUpdateDto;
}

const toUpdateRequest = (
  formData: PropertyLandlordUpdateDto
): PropertyLandlordUpdateRequest => ({
  ...toSubmitData(formData),
  latitude: formData.latitude ?? null,
  longitude: formData.longitude ?? null,
});

const pickChangedFields = (
  current: PropertyLandlordUpdateRequest,
  loaded: PropertyLandlordUpdateRequest
): PropertyLandlordUpdateRequest => {
  const loadedValues = new Map<string, unknown>(Object.entries(loaded));

  return Object.fromEntries(
    Object.entries(current).filter(
      ([field, value]) =>
        JSON.stringify(value) !== JSON.stringify(loadedValues.get(field))
    )
  );
};

export const useEditListing = (slug: string | string[] | undefined) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  const {
    formData: editedData,
    setFormData,
    validationErrors,
    showValidationErrors,
    isUploadingPhotos,
    photoUploadErrors,
    handlers,
  } = useListingForm(initialFormData);

  const loadedRef = useRef<LoadedListing | null>(null);
  const propertySlug = typeof slug === 'string' ? slug : undefined;

  const {
    data: property,
    isLoading,
    error,
  } = useQuery({
    queryKey: propertyQueryKeys.landlord.detail(propertySlug || ''),
    queryFn: () => propertiesLandlordApi.findOne(propertySlug!),
    enabled: !!propertySlug,
    staleTime: 5 * 60 * 1000,
  });

  const canBeActive =
    !property?.blockReason && property?.availabilityStatus !== 'rented';
  const formData = canBeActive
    ? editedData
    : { ...editedData, isActive: false };

  const updatePropertyMutation = useMutation<
    PropertyLandlordDto,
    ApiError,
    PropertyLandlordUpdateRequest
  >({
    mutationFn: (data) => propertiesLandlordApi.update(propertySlug!, data),
    onSuccess: (updatedProperty) => {
      queryClient.invalidateQueries({
        queryKey: propertyQueryKeys.all,
      });
      queryClient.setQueryData(
        propertyQueryKeys.landlord.detail(propertySlug!),
        updatedProperty
      );
      showSuccess('Listing updated successfully!');
      router.push('/landlord/my-listings');
    },
    onError: ({ code, message }) => {
      if (code === BLOCKED_ERROR_CODE || code === RENTED_ERROR_CODE) {
        queryClient.invalidateQueries({
          queryKey: propertyQueryKeys.landlord.all(),
        });
        showError(message);
        return;
      }

      showError('Failed to update listing. Please try again.');
    },
  });

  const updatePriceMutation = useMutation({
    mutationFn: ({ price, reason }: { price: number; reason: string }) =>
      propertiesLandlordApi.update(propertySlug!, {
        price,
        priceChangeReason: reason,
      }),
    onMutate: async ({ price }) => {
      await queryClient.cancelQueries({
        queryKey: propertyQueryKeys.landlord.detail(propertySlug!),
      });

      const previousProperty = queryClient.getQueryData<PropertyLandlordDto>(
        propertyQueryKeys.landlord.detail(propertySlug!)
      );

      queryClient.setQueryData(
        propertyQueryKeys.landlord.detail(propertySlug!),
        (old: PropertyLandlordDto | undefined) =>
          old ? { ...old, price } : undefined
      );

      setFormData((prev) => ({ ...prev, price }));

      return { previousProperty, previousPrice: editedData.price };
    },
    onSuccess: (updatedProperty) => {
      queryClient.invalidateQueries({
        queryKey: propertyQueryKeys.all,
      });
      queryClient.setQueryData(
        propertyQueryKeys.landlord.detail(propertySlug!),
        updatedProperty
      );
      if (loadedRef.current) {
        loadedRef.current.data.price = updatedProperty.price;
      }
      showSuccess(
        `Price updated to ${formatPrice(updatedProperty.price)} successfully!`
      );
    },
    onError: (_error, _variables, context) => {
      if (context?.previousProperty) {
        queryClient.setQueryData(
          propertyQueryKeys.landlord.detail(propertySlug!),
          context.previousProperty
        );
        setFormData((prev) => ({
          ...prev,
          price: context.previousPrice,
        }));
      }

      showError('Failed to update price. Please try again.');
    },
  });

  useEffect(() => {
    // Later refetches must not overwrite edits that are not saved yet.
    if (property && loadedRef.current?.slug !== property.slug) {
      const loadedData = {
        type: property.type,
        price: property.price,
        city: property.city,
        country: property.country,
        latitude:
          typeof property.latitude === 'string'
            ? parseFloat(property.latitude)
            : property.latitude,
        longitude:
          typeof property.longitude === 'string'
            ? parseFloat(property.longitude)
            : property.longitude,
        title: property.title || '',
        description: property.description || '',
        photos: property.photos.length > 0 ? property.photos : [''],
        features: property.features || {},
        isPopular: property.isPopular,
        isActive: property.isActive,
      };
      loadedRef.current = { slug: property.slug, data: loadedData };
      setFormData(loadedData);
    }
  }, [property, setFormData]);

  const handlePriceChange = async (
    newPrice: number,
    reason: string,
    onSaved?: () => void
  ) => {
    if (!propertySlug) return;
    updatePriceMutation.mutate(
      { price: newPrice, reason },
      { onSuccess: onSaved }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertySlug) return;

    const submitData = toUpdateRequest(formData);
    const validation = validateUpdateListing(submitData);

    showValidationErrors(validation.errors);

    if (!validation.isValid) {
      showError('Please fix the validation errors before submitting');
      return;
    }

    updatePropertyMutation.mutate(
      pickChangedFields(
        submitData,
        toUpdateRequest(loadedRef.current?.data ?? {})
      )
    );
  };

  return {
    formData,
    validationErrors,
    isSubmitting:
      updatePropertyMutation.isPending || updatePriceMutation.isPending,
    isUploadingPhotos,
    photoUploadErrors,
    isLoading,
    property: property || null,
    error: error ? 'Failed to load property' : null,
    ...handlers,
    handlePriceChange,
    handleSubmit,
  };
};
