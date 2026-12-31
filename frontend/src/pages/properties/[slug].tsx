import { GetServerSideProps } from 'next';
import Header from '@/components/features/landing/Header';
import Footer from '@/components/features/landing/Footer';
import { PropertyPublicDto } from '@/types/properties';
import { propertiesApi } from '@/lib/properties/api';
import PropertySEO from '@/components/features/properties/PropertySEO';
import PropertyPageLayout from '@/components/features/properties/PropertyPageLayout';

const NOT_FOUND_CODES: unknown[] = [404, 50_001];

const isNotFoundError = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  NOT_FOUND_CODES.includes(error.code);

interface PropertyPageProps {
  property: PropertyPublicDto | null;
}

export default function PropertyPage({ property }: PropertyPageProps) {
  return (
    <>
      {property && <PropertySEO property={property} />}
      <div className="min-h-screen bg-white">
        <Header />
        <main className="pb-8">
          {property ? (
            <PropertyPageLayout key={property.slug} property={property} />
          ) : (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
              <div className="text-center">
                <h1 className="text-2xl font-bold text-red-600 mb-4">Error</h1>
                <p className="text-gray-600">Failed to load property</p>
              </div>
            </div>
          )}
        </main>
        <Footer />
      </div>
    </>
  );
}

export const getServerSideProps: GetServerSideProps<PropertyPageProps> = async (
  context
) => {
  const slug = context.params?.slug;

  if (typeof slug !== 'string') {
    return { notFound: true };
  }

  try {
    return { props: { property: await propertiesApi.findBySlug(slug) } };
  } catch (error) {
    if (isNotFoundError(error)) {
      return { notFound: true };
    }

    context.res.statusCode = 500;
    return { props: { property: null } };
  }
};
