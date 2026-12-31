import { useState } from 'react';
import { useRouter } from 'next/router';
import { findLastSearch } from '@/lib/properties/last-search';
import { PropertyPublicDto, PropertyType } from '@/types/properties';
import { usePropertySearch } from './usePropertiesQuery';

const SIMILAR_LIMIT = 3;

export const usePropertyPage = ({ slug, type }: PropertyPublicDto) => {
  const router = useRouter();
  const searchType = type === PropertyType.RENT ? 'rent' : 'buy';
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [photoModalIndex, setPhotoModalIndex] = useState(0);

  // One extra listing, because the viewed one can be among the results.
  const { properties } = usePropertySearch(searchType, {
    page: 1,
    limit: SIMILAR_LIMIT + 1,
  });
  const similarProperties = properties
    .filter((property) => property.slug !== slug)
    .slice(0, SIMILAR_LIMIT);

  const handleBackToResults = () => {
    router.push(findLastSearch(searchType) ?? `/${searchType}`);
  };

  const openPhotoModal = (index: number = 0) => {
    setPhotoModalIndex(index);
    setIsPhotoModalOpen(true);
  };

  const closePhotoModal = () => {
    setIsPhotoModalOpen(false);
  };

  return {
    similarProperties,
    isPhotoModalOpen,
    photoModalIndex,
    handleBackToResults,
    openPhotoModal,
    closePhotoModal,
  };
};
