import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createListing } from '@/test/factories';
import { RecentProperties } from './RecentProperties';

describe('RecentProperties', () => {
  it('shows only the first three listings', () => {
    const titles = ['First', 'Second', 'Third', 'Fourth'];
    render(
      <RecentProperties
        properties={titles.map((title) =>
          createListing({ slug: title, title })
        )}
      />
    );

    expect(
      screen
        .getAllByRole('heading', { level: 3 })
        .map(({ textContent }) => textContent)
    ).toEqual(['First', 'Second', 'Third']);
  });

  it('leads to the new listing form when there are no listings', () => {
    render(<RecentProperties properties={[]} />);

    expect(screen.getByText('No properties yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add Property' })).toHaveAttribute(
      'href',
      '/landlord/add-listing'
    );
  });

  it.each([
    [1999.99, '$1,999.99'],
    [0, 'N/A'],
  ])('shows the price %s as %s', (price, label) => {
    render(<RecentProperties properties={[createListing({ price })]} />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
