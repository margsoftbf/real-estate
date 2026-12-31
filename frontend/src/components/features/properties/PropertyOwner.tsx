import React from 'react';
import PropertyImage from '@/components/shared/PropertyImage';
import { PropertyPublicDto } from '@/types/properties';
import { CallOutline, MessageOutline } from '@/assets/icons';
import { buildMailtoHref } from '@/utils/mailto';

interface PropertyOwnerProps {
  property: PropertyPublicDto;
}

const PropertyOwner = ({ property }: PropertyOwnerProps) => {
  const contactInfo = [
    {
      id: 1,
      value: property.owner.phoneNumber,
      href: `tel:${property.owner.phoneNumber}`,
      icon: <CallOutline className="w-4 h-4 mr-3" />,
    },
    {
      id: 2,
      value: property.owner.email,
      href: buildMailtoHref(property.owner.email),
      icon: <MessageOutline className="w-4 h-4 mr-3" stroke="currentColor" />,
    },
  ].filter(({ value }) => value);

  return (
    <div className="mb-6">
      <div className="bg-purple-50 border-2 border-purple-300 rounded-lg px-5 py-4">
        <h2 className="text-body-md font-semibold text-primary-black/60 mb-4">
          Property Owner
        </h2>
        <div className="flex items-center mb-6">
          {property.owner.avatarUrl ? (
            <PropertyImage
              src={property.owner.avatarUrl}
              alt={`${property.owner.firstName} ${property.owner.lastName}`}
              width={40}
              height={40}
              className="rounded-full"
            />
          ) : (
            <div className="w-10 h-10 bg-primary-violet rounded-full flex items-center justify-center">
              <span className="text-white font-medium text-xl">
                {property.owner.firstName?.[0] || '?'}
              </span>
            </div>
          )}
          <div className="ml-4">
            <h3 className="font-semibold text-gray-900">
              {property.owner.firstName} {property.owner.lastName}
            </h3>
          </div>
        </div>

        {contactInfo.map((item) => (
          <div
            className="mb-2 bg-purple-300 px-3 py-3 rounded-lg"
            key={item.id}
          >
            <a
              href={item.href}
              className="flex items-center font-semibold text-sm text-primary-violet-dark hover:text-primary-violet"
            >
              {item.icon}
              {item.value}
            </a>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PropertyOwner;
