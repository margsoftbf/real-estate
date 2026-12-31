import { ReactNode } from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createProperty } from '@/test/factories';
import {
  PropertyPublicDto,
  PropertyType,
} from '@/types/properties/public-types';
import PropertySEO from './PropertySEO';

vi.mock('next/head', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));

const renderSEO = (overrides: Partial<PropertyPublicDto> = {}) =>
  render(<PropertySEO property={createProperty(overrides)} />).container;

const getStructuredData = (container: HTMLElement): unknown =>
  JSON.parse(container.querySelector('script')?.textContent ?? '');

const getDescription = () =>
  document.querySelector('meta[name="description"]')?.getAttribute('content');

describe('PropertySEO', () => {
  it.each([
    [{}, 'Sunny flat | For Rent in Krakow | RentSmart'],
    [
      { title: null, type: PropertyType.SELL },
      'Property | For Sale in Krakow | RentSmart',
    ],
  ])('sets the page title for %j', (overrides, title) => {
    renderSEO(overrides);

    expect(document.title).toBe(title);
  });

  it('shortens a long description and adds the price without cents', () => {
    renderSEO({ description: 'a'.repeat(200), price: 1200.5 });

    expect(getDescription()).toContain(`${'a'.repeat(150)}. Price: $1,200.`);
    expect(getDescription()).not.toContain('a'.repeat(151));
  });

  it('does not double the full stop of the description', () => {
    renderSEO({ description: 'Close to the park.', price: 1000 });

    expect(getDescription()).toContain('Close to the park. Price: $1,000.');
  });

  it('describes a listing that has no description or price', () => {
    renderSEO({ description: null, price: 0 });

    expect(getDescription()).toContain(
      'Rental property in Krakow, Poland. Price: N/A.'
    );
  });

  it.each([
    [{ bedrooms: 2, bathrooms: 1 }, '$1,000. 2 bedrooms, 1 bathroom.'],
    [{ bathrooms: 2 }, '$1,000. 2 bathrooms.'],
    [null, '$1,000.'],
  ])('lists only the known rooms for %j', (features, ending) => {
    renderSEO({ features, price: 1000 });

    expect(getDescription()?.endsWith(ending)).toBe(true);
  });

  it('publishes a rental with a monthly price and only its real amenities', () => {
    const container = renderSEO({
      features: { bedrooms: 2, garage: false, airConditioning: true },
    });

    expect(getStructuredData(container)).toMatchObject({
      '@type': 'RentAction',
      url: expect.stringMatching(/\/properties\/sunny-flat$/),
      object: {
        address: { addressLocality: 'Krakow', addressCountry: 'Poland' },
        amenityFeature: [{ name: 'air Conditioning' }],
      },
      priceSpecification: { price: 1000, unitCode: 'MON' },
    });
  });

  it('publishes a sale as an offer', () => {
    const data = getStructuredData(
      renderSEO({ type: PropertyType.SELL, price: 350000 })
    );

    expect(data).toMatchObject({
      '@type': 'Product',
      offers: { price: 350000 },
    });
    expect(data).not.toHaveProperty('priceSpecification');
  });

  it('keeps a closing script tag from the title inside the data', () => {
    const title = '</script><img src=x>';
    const container = renderSEO({ title });

    expect(container.querySelector('script')?.innerHTML).not.toContain('<');
    expect(getStructuredData(container)).toMatchObject({ name: title });
  });
});
