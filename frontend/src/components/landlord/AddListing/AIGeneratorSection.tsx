import React from 'react';
import AIGenerateButton from '@/components/landlord/AIGenerateButton';
import { PropertyKind } from '@/lib/llm/api';
import { GeneratedListing } from '@/types/properties/generated-listing';
import { PropertyFeatures } from '@/types/properties/public-types';

type HomeType = NonNullable<PropertyFeatures['homeType']>;

const PROPERTY_KINDS: Record<HomeType, PropertyKind> = {
  apartment: 'apartment',
  condo: 'apartment',
  house: 'house',
  townhouse: 'house',
  studio: 'studio',
};

interface AIGeneratorSectionProps {
  homeType?: HomeType;
  location: string;
  onDescriptionGenerated: (data: GeneratedListing) => void;
}

const AIGeneratorSection: React.FC<AIGeneratorSectionProps> = ({
  homeType = 'apartment',
  location,
  onDescriptionGenerated,
}) => {
  return (
    <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 border border-blue-200">
      <div className="flex flex-col lg:flex-row gap-2 items-center justify-center lg:justify-between">
        <div className="text-center lg:text-left">
          <h2 className="text-lg font-semibold text-gray-800">
            AI-Powered Description Generator
          </h2>
          <p className="text-sm text-gray-600">
            Generate professional title and description instantly
          </p>
        </div>
        <AIGenerateButton
          onDescriptionGenerated={onDescriptionGenerated}
          propertyType={PROPERTY_KINDS[homeType]}
          location={location}
          className="px-6 py-2"
        />
      </div>
    </div>
  );
};

export default AIGeneratorSection;
