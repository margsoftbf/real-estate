import { useQuery } from '@tanstack/react-query';
import PropertyCard from '../shared/Property/PropertyCard';
import { propertiesApi } from '@/lib/properties/api';
import { propertyQueryKeys } from '@/lib/properties/query-keys';

const FEATURED_QUERY = { limit: 1, page: 1 };

const PropertyLoginSidebar = () => {
  const { data, isLoading } = useQuery({
    queryKey: propertyQueryKeys.list(FEATURED_QUERY),
    queryFn: () => propertiesApi.findAll(FEATURED_QUERY),
  });
  const property = data?.data[0];

  return (
    <div className="hidden lg:block w-1/2 bg-purple-50 p-12 rounded-md">
      <div className="flex flex-col items-center justify-center h-full">
        <div className="max-w-sm">
          {property && (
            <PropertyCard property={property} priority canSave={false} />
          )}
          {isLoading && (
            <div className="w-full max-w-96 h-80 bg-gray-200 rounded-lg animate-pulse" />
          )}
        </div>
      </div>
    </div>
  );
};

export default PropertyLoginSidebar;
