import PropertySearchPage from '@/components/features/properties/PropertySearchPage';
import { useBuy } from '@/hooks/properties';

const BuyPage = () => (
  <PropertySearchPage
    search={useBuy()}
    breadcrumb="Buy"
    heading="Search properties to buy"
    seo={{
      title: 'Properties for Sale | Buy Houses & Apartments | RentSmart',
      description:
        'Browse properties for sale. Find houses, apartments, and condos. Filter by price, location and features. Start your home buying journey today.',
      keywords:
        'properties for sale, buy house, buy apartment, homes for sale, real estate purchase, property search',
    }}
  />
);

export default BuyPage;
