import PropertyImage from '@/components/shared/PropertyImage';
import Link from 'next/link';
import {
  BedOutline,
  BathOutline,
  AreaIcon,
  StarIconPopular,
  ImageOutline,
} from '@/assets/icons';
import { PropertyPublicListItemDto } from '@/types/properties';
import { formatPrice } from '@/utils/formatPrice';
import { pluralize } from '@/utils/pluralize';
import SavePropertyButton from './SavePropertyButton';

type PropertyCardProps = {
  property: PropertyPublicListItemDto;
  priority?: boolean;
  canSave?: boolean;
};

const PropertyCard = ({
  property,
  priority = false,
  canSave = true,
}: PropertyCardProps) => {
  const firstPhoto = property.photos?.[0];
  const hasPhoto = !!firstPhoto;
  const priceText = property.type === 'rent' ? '/month' : '';
  const bedrooms = property.features?.bedrooms || 0;
  const bathrooms = property.features?.bathrooms || 0;
  const area = property.features?.area ? `${property.features.area} m²` : 'N/A';

  return (
    <div className="relative w-full max-w-96 mx-auto">
      <Link
        href={`/properties/${property.slug}`}
        className="block min-h-[44px]"
      >
        <div className="bg-white rounded-lg shadow-md overflow-hidden cursor-pointer hover:shadow-lg transition-all duration-300 hover:border-primary-violet-dark border border-transparent">
          <div className="relative h-48">
            {hasPhoto ? (
              <>
                <PropertyImage
                  src={firstPhoto}
                  alt={property.title || 'Property'}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover"
                  priority={priority}
                />
                <div className="absolute w-full h-full bg-gradient-to-b from-black/30 to-transparent"></div>
              </>
            ) : (
              <div className="w-full h-full bg-gray-100 flex flex-col items-center justify-center border-b border-gray-200">
                <ImageOutline className="w-12 h-12 text-gray-400 mb-2" />
                <span className="text-gray-500 text-sm">No photo</span>
              </div>
            )}
            {property.isPopular && (
              <div className="absolute top-2 left-2 bg-primary-violet-dark text-white border border-primary-violet-dark text-xs font-bold px-3 py-2 rounded-md flex items-center gap-1.5 z-10">
                <StarIconPopular className="w-4 h-4 text-white" />
                POPULAR
              </div>
            )}
          </div>
          <div className="p-4">
            <div className="flex justify-between items-start">
              <div className={canSave ? 'pr-14' : undefined}>
                <p className="text-primary-violet-dark text-body-xl font-bold flex items-center gap-1">
                  {formatPrice(property.price)}
                  <span className="text-primary-black opacity-70 text-body-sm font-normal">
                    {priceText}
                  </span>
                </p>
                <h2 className="text-body-lg font-bold text-gray-900 mt-1 line-clamp-1 mb-2">
                  {property.title || 'Untitled Property'}
                </h2>
                <p className="text-gray-500 text-sm line-clamp-1">
                  {property.city}, {property.country}
                </p>
              </div>
            </div>
            <div className="flex justify-between items-center gap-4 mt-2 pt-4 border-t border-gray-200">
              <div className="flex items-center gap-1.5 text-gray-600">
                <BedOutline className="w-5 h-5 text-primary-violet" />
                <span className="text-sm">{pluralize(bedrooms, 'Bed')}</span>
              </div>
              <div className="flex items-center gap-1.5 text-gray-600">
                <BathOutline className="w-5 h-5 text-primary-violet" />
                <span className="text-sm">
                  {pluralize(bathrooms, 'Bathroom')}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-gray-600">
                <AreaIcon className="w-5 h-5 text-primary-violet" />
                <span className="text-sm">{area}</span>
              </div>
            </div>
          </div>
        </div>
      </Link>
      {canSave && (
        <SavePropertyButton
          property={property}
          className="absolute top-52 right-4"
        />
      )}
    </div>
  );
};

export default PropertyCard;
