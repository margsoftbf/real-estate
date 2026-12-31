import React from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import AppLayout from '@/components/layout/AppLayout';
import { useLandlordPage } from '@/hooks/auth/useLandlordPage';
import LoadingState from '@/components/shared/LoadingState';
import ErrorState from '@/components/shared/ErrorState';
import { ButtonLoading } from '@/components/ui/Loading';
import Button from '@/components/ui/Button/Button';
import PropertyHistory from '@/components/features/property-history/PropertyHistory';
import { useEditListing } from '@/hooks/landlord/listing/useEditListing';
import { PropertyType } from '@/types/properties';
import {
  propertiesLandlordApi,
  PropertyLandlordDto,
} from '@/lib/properties/for-landlord/api';
import { propertyQueryKeys } from '@/lib/properties/query-keys';
import {
  BasicInformationSection,
  PropertyPhotosSection,
  PropertyFeaturesSection,
  ListingSettingsSection,
  EditListingInformationSection,
  PriceChangeSection,
  BlockedListingNotice,
} from '@/components/landlord/AddListing';

const getPublishingBlocker = ({
  blockReason,
  availabilityStatus,
  type,
}: PropertyLandlordDto) => {
  if (blockReason) {
    return 'You can publish this listing after an administrator unblocks it.';
  }

  if (availabilityStatus === 'rented') {
    return type === PropertyType.SELL
      ? 'This home is sold. To publish it again, cancel the sale on the Applications page.'
      : 'This home is rented. To publish it again, end the rental on the Applications page.';
  }
};

const EditListingPage = () => {
  const router = useRouter();
  const { slug } = router.query;
  const {
    landlord: userInfo,
    isLoading: userLoading,
    isError: isUserError,
    refetch: refetchUser,
  } = useLandlordPage();

  const {
    formData,
    validationErrors,
    isSubmitting,
    isUploadingPhotos,
    photoUploadErrors,
    isLoading,
    property,
    error,

    handleChange,
    handleCity,
    handleFeature,
    handlePhoto,
    addPhoto,
    removePhoto,
    uploadPhotos,
    handlePriceChange,

    handleSubmit,
  } = useEditListing(slug);

  if (userLoading || isLoading) {
    return <LoadingState />;
  }

  if (isUserError) {
    return (
      <ErrorState error="Failed to load your account." onRetry={refetchUser} />
    );
  }

  if (!userInfo) {
    return null;
  }

  if (error || !property) {
    return (
      <AppLayout userRole={userInfo.role} userInfo={userInfo}>
        <ErrorState
          error={error || 'Property not found'}
          onRetry={() => router.reload()}
        />
      </AppLayout>
    );
  }

  return (
    <AppLayout userRole={userInfo.role} userInfo={userInfo}>
      <Head>
        <title>Edit Listing: {property.title} | Property Manager</title>
      </Head>

      <div className="max-w-4xl mx-auto p-4 md:p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Edit Listing</h1>
          <p className="text-gray-600 mt-2">
            Update your property listing details
          </p>
        </div>

        {property.blockReason && (
          <BlockedListingNotice reason={property.blockReason} />
        )}

        <form onSubmit={handleSubmit} className="space-y-8" noValidate>
          <BasicInformationSection
            formData={formData}
            validationErrors={validationErrors}
            onInputChange={handleChange}
            onCitySelect={handleCity}
          />
          <PriceChangeSection
            currentPrice={property.price}
            onPriceChange={handlePriceChange}
            validationErrors={validationErrors}
          />
          <PropertyPhotosSection
            photos={formData.photos || ['']}
            validationErrors={validationErrors}
            onPhotoChange={handlePhoto}
            onAddPhoto={addPhoto}
            onRemovePhoto={removePhoto}
            isUploading={isUploadingPhotos}
            uploadErrors={photoUploadErrors}
            onUploadPhotos={uploadPhotos}
          />

          <PropertyFeaturesSection
            features={formData.features || {}}
            validationErrors={validationErrors}
            onFeatureChange={handleFeature}
          />

          <EditListingInformationSection property={property} />

          <ListingSettingsSection
            isPopular={formData.isPopular || false}
            isActive={formData.isActive !== false}
            publishingBlocker={getPublishingBlocker(property)}
            onIsPopularChange={(value) => handleChange('isPopular', value)}
            onIsActiveChange={(value) => handleChange('isActive', value)}
          />

          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/landlord/my-listings')}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || isUploadingPhotos}>
              {isSubmitting ? (
                <div className="flex items-center space-x-2">
                  <ButtonLoading />
                  <span>Updating...</span>
                </div>
              ) : (
                'Update Listing'
              )}
            </Button>
          </div>
        </form>

        <section
          aria-labelledby="listing-history"
          className="mt-8 bg-white rounded-lg shadow-sm border p-6"
        >
          <h2 id="listing-history" className="text-xl font-semibold mb-6">
            Change History
          </h2>
          <PropertyHistory
            queryKey={propertyQueryKeys.landlord.history(property.slug)}
            loadHistory={() => propertiesLandlordApi.findHistory(property.slug)}
          />
        </section>
      </div>
    </AppLayout>
  );
};

export default EditListingPage;
