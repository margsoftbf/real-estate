import React from 'react';
import PropertyImage from '@/components/shared/PropertyImage';
import ListingStateBadge from '@/components/shared/Property/ListingStateBadge';
import { useRouter } from 'next/router';
import {
  PropertyInterestDto,
  PropertyLandlordDto,
} from '@/lib/properties/for-landlord/api';
import { EditOutline, TrashOutline, EyeOutline } from '@/assets/icons';
import { PropertyType } from '@/types/properties/public-types';
import { pluralize } from '@/utils/pluralize';
import { formatPrice } from '@/utils/formatPrice';

const describeInterest = ({
  saved,
  inquiries,
  applications,
}: PropertyInterestDto): string =>
  [
    saved > 0 && `${saved} saved`,
    inquiries > 0 && pluralize(inquiries, 'question'),
    applications > 0 && pluralize(applications, 'application'),
  ]
    .filter(Boolean)
    .join(', ');

interface PropertyListItemProps {
  property: PropertyLandlordDto;
  onDelete: (slug: string, title: string) => void;
}

const PropertyListItem = ({ property, onDelete }: PropertyListItemProps) => {
  const router = useRouter();

  const getTypeBadge = (type: PropertyType) => {
    switch (type) {
      case PropertyType.RENT:
        return { label: 'RENT', color: 'bg-blue-100 text-blue-700' };
      case PropertyType.SELL:
        return { label: 'SALE', color: 'bg-green-100 text-green-700' };
      default:
        return { label: 'UNKNOWN', color: 'bg-gray-100 text-gray-700' };
    }
  };

  const area = property.features?.area && `${property.features.area} m²`;
  const interest = property.interest && describeInterest(property.interest);
  const typeBadge = getTypeBadge(property.type);

  return (
    <div className="p-4 hover:bg-gray-50 transition-colors">
      <div className="flex items-center gap-4">
        <div className="flex-shrink-0 w-16 h-16 md:w-20 md:h-20 bg-gray-100 rounded-lg overflow-hidden relative">
          {property.photos?.[0] ? (
            <PropertyImage
              src={property.photos[0]}
              alt={property.title || 'Property'}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 64px, 80px"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400 text-xs">
              No Image
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h2 className="text-sm md:text-base font-semibold text-gray-900 line-clamp-2">
                {property.title || 'Untitled Property'}
              </h2>
              <p className="text-xs md:text-sm text-gray-600 truncate mt-0.5">
                {property.city}, {property.country}
              </p>
              {interest && (
                <p className="text-xs text-gray-600 mt-0.5">{interest}</p>
              )}
              <div className="md:hidden mt-1">
                <span className="text-xs text-gray-500">{area}</span>
              </div>
            </div>

            <div className="flex-shrink-0 flex-col md:flex-row flex-wrap ml-2 flex gap-1">
              <span
                className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${typeBadge.color}`}
              >
                {typeBadge.label}
              </span>
              {!property.isActive && <ListingStateBadge listing={property} />}
            </div>

            <div className="hidden md:flex flex-shrink-0 ml-4 text-right">
              <span className="text-sm text-gray-900 font-medium">{area}</span>
            </div>
          </div>

          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center gap-4">
              <span className="text-sm md:text-base font-bold text-primary-violet">
                {formatPrice(property.price)}
              </span>

              <div className="hidden sm:flex items-center gap-2 text-xs text-gray-500">
                {!!property.features?.bedrooms && (
                  <span>{property.features.bedrooms} bed</span>
                )}
                {!!property.features?.bathrooms && (
                  <span>{property.features.bathrooms} bath</span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-0.5">
              {property.isActive && (
                <button
                  onClick={() => router.push(`/properties/${property.slug}`)}
                  className="p-2.5 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-xl transition-all duration-200 cursor-pointer group"
                  title="View Property"
                >
                  <EyeOutline className="w-5 h-5 group-hover:scale-110 transition-transform" />
                </button>
              )}
              <button
                onClick={() =>
                  router.push(`/landlord/edit-listing/${property.slug}`)
                }
                className="p-2.5 text-green-500 hover:text-green-700 hover:bg-green-50 rounded-xl transition-all duration-200 cursor-pointer group"
                title="Edit Property"
              >
                <EditOutline className="w-5 h-5 group-hover:scale-110 transition-transform" />
              </button>
              <button
                onClick={() =>
                  onDelete(property.slug, property.title || 'Untitled Property')
                }
                className="p-2.5 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200 cursor-pointer group"
                title="Delete Property"
              >
                <TrashOutline className="w-5 h-5 group-hover:scale-110 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyListItem;
