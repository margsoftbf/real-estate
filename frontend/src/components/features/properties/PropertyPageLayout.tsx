import { PropertyPublicDto } from '@/types/properties';
import PhotoModal from '@/components/shared/PhotoModal';
import SavePropertyButton from '@/components/shared/Property/SavePropertyButton';
import PropertyHeader from '@/components/features/properties/PropertyHeader';
import PropertyActions from '@/components/features/properties/PropertyActions';
import PropertyPhotos from '@/components/features/properties/PropertyPhotos';
import PropertyPriceBox from '@/components/features/properties/PropertyPriceBox';
import PropertyFeatures from '@/components/features/properties/PropertyFeatures';
import PropertyOwner from '@/components/features/properties/PropertyOwner';
import PropertyLocation from '@/components/features/properties/PropertyLocation';
import SimilarProperties from '@/components/features/properties/SimilarProperties';
import ApplicationForm from '@/components/features/applications/ApplicationForm';
import InquiryForm from '@/components/features/inquiries/InquiryForm';
import BackToResultsButton from '@/components/features/properties/BackToResultsButton';
import PropertyDescription from '@/components/features/properties/PropertyDescription';
import PropertyPriceHistory from '@/components/features/properties/PropertyPriceHistory';
import { usePropertyPage } from '@/hooks/properties/usePropertyPage';

interface PropertyPageLayoutProps {
  property: PropertyPublicDto;
}

export default function PropertyPageLayout({
  property,
}: PropertyPageLayoutProps) {
  const {
    similarProperties,
    isPhotoModalOpen,
    photoModalIndex,
    handleBackToResults,
    openPhotoModal,
    closePhotoModal,
  } = usePropertyPage(property);

  return (
    <>
      <div className="lg:hidden bg-white border-b border-gray-100 sticky top-0 left-0 z-10">
        <BackToResultsButton onClick={handleBackToResults} isMobile />
      </div>

      <BackToResultsButton onClick={handleBackToResults} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="lg:flex lg:justify-between lg:items-center lg:mb-4">
          <PropertyHeader property={property} />
          <div className="flex items-center gap-2 mb-4 lg:mb-0">
            <PropertyActions />
            <SavePropertyButton property={property} />
          </div>
        </div>

        <div className="flex flex-col lg:grid lg:grid-cols-12 lg:gap-8">
          <div className="contents lg:block lg:col-span-8">
            <div className="order-1">
              <PropertyPhotos
                property={property}
                onOpenPhotoModal={openPhotoModal}
              />
            </div>
            <div className="order-3">
              <PropertyDescription description={property.description} />
            </div>
            <div className="order-5">
              <PropertyFeatures property={property} />
              <PropertyPriceHistory
                price={property.price}
                type={property.type}
                createdAt={property.createdAt}
                priceHistory={property.priceHistory}
              />
              <PropertyLocation property={property} />
            </div>
          </div>

          <div className="contents lg:block lg:col-span-4">
            <div className="order-2">
              <PropertyPriceBox property={property} />
            </div>
            <div className="order-4">
              <PropertyOwner property={property} />
              <InquiryForm property={property} />
              <ApplicationForm property={property} />
            </div>
          </div>
        </div>

        <SimilarProperties
          similarProperties={similarProperties}
          currentPropertyType={property.type}
        />
      </div>

      {property.photos && (
        <PhotoModal
          isOpen={isPhotoModalOpen}
          onClose={closePhotoModal}
          photos={property.photos}
          initialIndex={photoModalIndex}
          propertyTitle={property.title || 'Property'}
        />
      )}
    </>
  );
}
