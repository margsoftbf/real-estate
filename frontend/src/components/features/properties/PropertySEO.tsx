import Head from 'next/head';
import { PropertyPublicDto } from '@/types/properties';
import { SITE_URL } from '@/lib/site';
import { serializeJsonLd } from '@/utils/jsonLd';
import { formatPrice } from '@/utils/formatPrice';
import { pluralize } from '@/utils/pluralize';

interface PropertySEOProps {
  property: PropertyPublicDto;
}

const buildMetaDescription = ({
  description,
  type,
  city,
  country,
  price,
  features,
}: PropertyPublicDto): string => {
  const kind = type === 'rent' ? 'Rental property' : 'Property for sale';
  const rooms = [
    features?.bedrooms && pluralize(features.bedrooms, 'bedroom'),
    features?.bathrooms && pluralize(features.bathrooms, 'bathroom'),
  ].filter(Boolean);

  return [
    description?.slice(0, 150) || `${kind} in ${city}, ${country}`,
    `Price: ${price ? formatPrice(Math.floor(price)) : 'N/A'}`,
    rooms.join(', '),
  ]
    .filter(Boolean)
    .map((sentence) => (sentence.endsWith('.') ? sentence : `${sentence}.`))
    .join(' ');
};

export default function PropertySEO({ property }: PropertySEOProps) {
  const url = `${SITE_URL}/properties/${property.slug}`;
  const title = `${property.title || 'Property'} | ${property.type === 'rent' ? 'For Rent' : 'For Sale'} in ${property.city} | RentSmart`;
  const description = buildMetaDescription(property);

  const generateStructuredData = () => {
    return {
      '@context': 'https://schema.org',
      '@type': property.type === 'rent' ? 'RentAction' : 'Product',
      name: property.title || 'Property',
      description: property.description,
      url,
      image: property.photos?.[0] || '',
      ...(property.type === 'rent'
        ? {
            object: {
              '@type': 'Accommodation',
              name: property.title,
              description: property.description,
              address: {
                '@type': 'PostalAddress',
                addressLocality: property.city,
                addressCountry: property.country,
              },
              amenityFeature: Object.entries(property.features || {})
                .filter(([, value]) => value === true)
                .map(([key]) => ({
                  '@type': 'LocationFeatureSpecification',
                  name: key.replace(/([A-Z])/g, ' $1').trim(),
                })),
            },
            priceSpecification: {
              '@type': 'PriceSpecification',
              price: property.price,
              priceCurrency: 'USD',
              unitCode: 'MON',
            },
          }
        : {
            offers: {
              '@type': 'Offer',
              price: property.price,
              priceCurrency: 'USD',
              availability: 'https://schema.org/InStock',
            },
            address: {
              '@type': 'PostalAddress',
              addressLocality: property.city,
              addressCountry: property.country,
            },
          }),
    };
  };

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        {property.photos?.[0] && (
          <meta property="og:image" content={property.photos[0]} />
        )}
        <meta
          name="keywords"
          content={`${property.city}, ${property.country}, ${property.type === 'rent' ? 'rental' : 'for sale'}, property, real estate, ${property.features?.homeType || 'home'}`}
        />
      </Head>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(generateStructuredData()),
        }}
      />
    </>
  );
}
