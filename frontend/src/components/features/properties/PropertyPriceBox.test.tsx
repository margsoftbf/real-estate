import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createProperty } from '@/test/factories';
import { PropertyType } from '@/types/properties/public-types';
import PropertyPriceBox from './PropertyPriceBox';

describe('PropertyPriceBox', () => {
  it('shows the full monthly price for a rental', () => {
    render(<PropertyPriceBox property={createProperty({ price: 2499.99 })} />);

    expect(screen.getByText('$2,499.99')).toHaveTextContent('$2,499.99/month');
    expect(screen.getByText('For Rent')).toBeInTheDocument();
  });

  it('shows a one-time price for a sale', () => {
    render(
      <PropertyPriceBox
        property={createProperty({ type: PropertyType.SELL, price: 350000 })}
      />
    );

    expect(screen.getByText('$350,000')).toBeInTheDocument();
    expect(screen.getByText('For Sale')).toBeInTheDocument();
    expect(screen.queryByText('/month')).not.toBeInTheDocument();
  });

  it('shows only the features that are known', () => {
    render(
      <PropertyPriceBox
        property={createProperty({ features: { bedrooms: 2, area: 48 } })}
      />
    );

    expect(screen.getByText('Bed').parentElement).toHaveTextContent('Bed2');
    expect(screen.getByText('48 m²')).toBeInTheDocument();
    expect(screen.queryByText('Bath')).not.toBeInTheDocument();
  });

  it('shows no features when the listing has none', () => {
    render(<PropertyPriceBox property={createProperty({ features: null })} />);

    expect(screen.queryByText(/^(Bed|Bath|Area)$/)).not.toBeInTheDocument();
  });
});
