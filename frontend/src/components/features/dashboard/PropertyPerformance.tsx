import React from 'react';
import { formatPrice } from '@/utils/formatPrice';

interface PropertyPerformanceProps {
  averagePrice: number | null;
  activeCount: number;
  totalCount: number;
}

export const PropertyPerformance = ({
  averagePrice,
  activeCount,
  totalCount,
}: PropertyPerformanceProps) => {
  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border">
      <h2 className="text-lg font-semibold mb-4">Property Performance</h2>
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Average Price</span>
          <span className="font-medium">
            {averagePrice === null ? 'N/A' : formatPrice(averagePrice)}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Active Listings</span>
          <span className="font-medium">{activeCount}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Total Properties</span>
          <span className="font-medium">{totalCount}</span>
        </div>
      </div>
    </div>
  );
};
