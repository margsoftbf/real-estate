import { useRouter } from 'next/router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/contexts/ToastContext';
import {
  propertiesLandlordApi,
  PropertyLandlordCreateDto,
} from '@/lib/properties/for-landlord/api';
import { GeneratedListing } from '@/types/properties/generated-listing';
import { PropertyType } from '@/types/properties/public-types';
import { validateCreateListing } from '@/validation/listingValidation';
import { propertyQueryKeys } from '@/lib/properties/query-keys';
import { useListingForm } from './useListingForm';

const initialFormData: PropertyLandlordCreateDto = {
  type: PropertyType.RENT,
  price: 0,
  city: '',
  country: '',
  latitude: undefined,
  longitude: undefined,
  title: '',
  description: '',
  photos: [''],
  features: {
    bedrooms: 0,
    bathrooms: 0,
    area: 0,
    parkingSpaces: 0,
    homeType: 'apartment',
    laundry: 'none',
    heating: 'central',
    furnished: false,
    petsAllowed: false,
    smokingAllowed: false,
    balcony: false,
    garden: false,
    garage: false,
    elevator: false,
    airConditioning: false,
    dishwasher: false,
    washerDryer: false,
    internet: false,
    cable: false,
  },
  isPopular: false,
  isActive: true,
};

export const useAddProperty = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  const {
    formData,
    setFormData,
    validationErrors,
    clearErrors,
    showValidationErrors,
    getSubmitData,
    isUploadingPhotos,
    photoUploadErrors,
    handlers,
  } = useListingForm(initialFormData);

  const createPropertyMutation = useMutation({
    mutationFn: (data: PropertyLandlordCreateDto) =>
      propertiesLandlordApi.create(data),
    onSuccess: (newProperty) => {
      queryClient.invalidateQueries({ queryKey: propertyQueryKeys.all });
      queryClient.setQueryData(
        propertyQueryKeys.landlord.detail(newProperty.slug),
        newProperty
      );
      showSuccess('Listing created successfully!');
      router.push('/landlord/my-listings');
    },
    onError: () => {
      showError('Failed to create listing. Please try again.');
    },
  });

  const handleAI = ({ title, description, price }: GeneratedListing) => {
    const generatedFields = Object.fromEntries(
      Object.entries({ title, description, price }).filter(([, value]) => value)
    );

    setFormData((prev) => ({ ...prev, ...generatedFields }));
    clearErrors(...Object.keys(generatedFields));
    showSuccess('AI description applied!');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const submitData = getSubmitData();
    const validation = validateCreateListing(submitData);

    showValidationErrors(validation.errors);

    if (!validation.isValid) {
      showError('Please fix the validation errors before submitting');
      return;
    }

    createPropertyMutation.mutate(submitData);
  };

  return {
    formData,
    validationErrors,
    isSubmitting: createPropertyMutation.isPending,
    isUploadingPhotos,
    photoUploadErrors,
    ...handlers,
    handleSubmit,
    handleAI,
  };
};
