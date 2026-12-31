import React, { useState, useEffect, useRef } from 'react';
import { CloseOutline } from '@/assets/icons';
import Button from '@/components/ui/Button/Button';
import EditableInput from '@/components/common/EditableInput';
import EditableSelect from '@/components/common/EditableSelect';
import EditableNumberRange from '@/components/common/EditableNumberRange';
import {
  HEATING_OPTIONS,
  HOME_TYPE_OPTIONS,
  LAUNDRY_OPTIONS,
} from '@/config/propertyOptions';
import {
  BooleanFilter,
  PropertyModalFilters,
  toModalFilters,
} from '@/lib/properties/filters';
import FilterToggle from './FilterToggle';

interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  filters: PropertyModalFilters;
  onApplyFilters: (filters: PropertyModalFilters) => void;
}

interface RangeFilter {
  label: string;
  field:
    | 'Price'
    | 'Bedrooms'
    | 'Bathrooms'
    | 'Area'
    | 'ParkingSpaces'
    | 'YearBuilt';
  placeholder: { min: string; max: string };
}

interface ToggleFilter {
  label: string;
  field: BooleanFilter;
}

const PRICE_RANGE: RangeFilter = {
  label: 'Price Range ($)',
  field: 'Price',
  placeholder: { min: 'Min Price', max: 'Max Price' },
};

const ROOM_RANGES: RangeFilter[] = [
  {
    label: 'Bedrooms',
    field: 'Bedrooms',
    placeholder: { min: 'Min', max: 'Max' },
  },
  {
    label: 'Bathrooms',
    field: 'Bathrooms',
    placeholder: { min: 'Min', max: 'Max' },
  },
  {
    label: 'Area (m²)',
    field: 'Area',
    placeholder: { min: 'Min Area', max: 'Max Area' },
  },
  {
    label: 'Parking Spaces',
    field: 'ParkingSpaces',
    placeholder: { min: 'Min', max: 'Max' },
  },
  {
    label: 'Year Built',
    field: 'YearBuilt',
    placeholder: { min: 'From Year', max: 'To Year' },
  },
];

const AMENITY_TOGGLES: ToggleFilter[] = [
  { label: 'Furnished', field: 'furnished' },
  { label: 'Pets Allowed', field: 'petsAllowed' },
  { label: 'Smoking Allowed', field: 'smokingAllowed' },
  { label: 'Balcony', field: 'balcony' },
  { label: 'Garden', field: 'garden' },
];

const TOGGLE_SECTIONS: { title: string; toggles: ToggleFilter[] }[] = [
  {
    title: 'Building Features',
    toggles: [
      { label: 'Garage', field: 'garage' },
      { label: 'Elevator', field: 'elevator' },
      { label: 'Air Conditioning', field: 'airConditioning' },
    ],
  },
  {
    title: 'Appliances',
    toggles: [
      { label: 'Dishwasher', field: 'dishwasher' },
      { label: 'Washer/Dryer', field: 'washerDryer' },
    ],
  },
  {
    title: 'Utilities',
    toggles: [
      { label: 'Internet', field: 'internet' },
      { label: 'Cable TV', field: 'cable' },
    ],
  },
];

const FilterSection = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <div className="space-y-4">
    <h3 className="text-lg font-medium text-gray-900 border-b pb-2">{title}</h3>
    {children}
  </div>
);

const FilterModal = ({
  isOpen,
  onClose,
  filters,
  onApplyFilters,
}: FilterModalProps) => {
  const [localFilters, setLocalFilters] = useState(filters);
  const previousIsOpenRef = useRef<boolean>(false);

  useEffect(() => {
    if (isOpen && !previousIsOpenRef.current) {
      setLocalFilters(filters);
    }
    previousIsOpenRef.current = isOpen;
  }, [isOpen, filters]);

  if (!isOpen) return null;

  const updateFilter = <Key extends keyof PropertyModalFilters>(
    key: Key,
    value: PropertyModalFilters[Key]
  ) => {
    setLocalFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleApply = () => {
    onApplyFilters(localFilters);
    onClose();
  };

  const handleClear = () => {
    setLocalFilters(toModalFilters({}));
  };

  const renderRange = ({ label, field, placeholder }: RangeFilter) => {
    const minKey = `min${field}` as const;
    const maxKey = `max${field}` as const;

    return (
      <EditableNumberRange
        key={field}
        label={label}
        minFieldName={minKey}
        maxFieldName={maxKey}
        minValue={localFilters[minKey]}
        maxValue={localFilters[maxKey]}
        onMinChange={(value) => updateFilter(minKey, value)}
        onMaxChange={(value) => updateFilter(maxKey, value)}
        placeholder={placeholder}
      />
    );
  };

  const renderToggles = (toggles: ToggleFilter[]) => (
    <div className="space-y-3">
      {toggles.map(({ label, field }) => (
        <FilterToggle
          key={field}
          label={label}
          value={localFilters[field]}
          onChange={(value) => updateFilter(field, value)}
        />
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[9999] overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/70 transition-opacity"
        onClick={onClose}
      />

      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="bg-white border-b px-6 py-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">
              Filter Properties
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <CloseOutline className="w-6 h-6" />
            </button>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <FilterSection title="Basic Filters">
                {renderRange(PRICE_RANGE)}
                <EditableInput
                  fieldName="city"
                  label="City"
                  placeholder="Enter city name"
                  type="text"
                  value={localFilters.city}
                  onChange={(e) => updateFilter('city', e.target.value)}
                />
                <EditableSelect
                  fieldName="homeType"
                  label="Home Type"
                  placeholder="Any"
                  options={HOME_TYPE_OPTIONS}
                  value={localFilters.homeType}
                  onChange={(e) => updateFilter('homeType', e.target.value)}
                />
              </FilterSection>

              <FilterSection title="Rooms & Space">
                {ROOM_RANGES.map(renderRange)}
              </FilterSection>

              <FilterSection title="Amenities & Features">
                <EditableSelect
                  fieldName="laundry"
                  label="Laundry"
                  placeholder="Any"
                  options={LAUNDRY_OPTIONS}
                  value={localFilters.laundry}
                  onChange={(e) => updateFilter('laundry', e.target.value)}
                />
                <EditableSelect
                  fieldName="heating"
                  label="Heating"
                  placeholder="Any"
                  options={HEATING_OPTIONS}
                  value={localFilters.heating}
                  onChange={(e) => updateFilter('heating', e.target.value)}
                />
                {renderToggles(AMENITY_TOGGLES)}
              </FilterSection>

              {TOGGLE_SECTIONS.map(({ title, toggles }) => (
                <FilterSection key={title} title={title}>
                  {renderToggles(toggles)}
                </FilterSection>
              ))}
            </div>
          </div>

          <div className="bg-white border-t px-6 py-4 flex gap-3">
            <Button
              variant="outline"
              size="md"
              onClick={handleClear}
              className="flex-1"
            >
              Clear All
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleApply}
              className="flex-1"
            >
              Apply Filters
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FilterModal;
