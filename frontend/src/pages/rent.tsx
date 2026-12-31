import PropertySearchPage from '@/components/features/properties/PropertySearchPage';
import { useRent } from '@/hooks/properties';

const RentPage = () => (
  <PropertySearchPage
    search={useRent()}
    breadcrumb="Rent"
    heading="Search properties to rent"
    seo={{
      title: 'Properties for Rent | Rental Apartments & Houses | RentSmart',
      description:
        'Find rental properties including apartments, houses, and condos. Advanced search with filters for price, location, amenities. Detailed listings available.',
      keywords:
        'properties for rent, rental apartments, rent house, apartment rentals, rental search, property rentals',
    }}
  />
);

export default RentPage;
