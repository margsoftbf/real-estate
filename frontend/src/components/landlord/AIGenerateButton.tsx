import React, { useState } from 'react';
import Button from '@/components/ui/Button/Button';
import AIDescriptionModal from './AIDescriptionModal';
import { PropertyKind } from '@/lib/llm/api';
import { GeneratedListing } from '@/types/properties/generated-listing';

interface AIGenerateButtonProps {
  onDescriptionGenerated: (data: GeneratedListing) => void;
  propertyType?: PropertyKind;
  location?: string;
  className?: string;
}

const AIGenerateButton: React.FC<AIGenerateButtonProps> = ({
  onDescriptionGenerated,
  propertyType,
  location,
  className = '',
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        onClick={() => setIsModalOpen(true)}
        className={`bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white ${className}`}
      >
        Generate with AI
        <span className="ml-1 text-xs bg-white text-black font-bold bg-opacity-20 px-1.5 py-0.5 rounded-full">
          FREE
        </span>
      </Button>

      {isModalOpen && (
        <AIDescriptionModal
          onClose={() => setIsModalOpen(false)}
          onGenerated={onDescriptionGenerated}
          propertyType={propertyType}
          location={location}
        />
      )}
    </>
  );
};

export default AIGenerateButton;
