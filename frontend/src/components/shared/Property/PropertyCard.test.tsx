import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createProperty } from '@/test/factories';
import { renderWithProviders } from '@/test/renderWithProviders';
import PropertyCard from './PropertyCard';

vi.mock('next-auth/react', () => ({
  useSession: () => ({ status: 'unauthenticated' }),
}));

describe('PropertyCard', () => {
  it('shows the full price', () => {
    renderWithProviders(
      <PropertyCard property={createProperty({ price: 999.99 })} />
    );

    expect(screen.getByText('$999.99')).toHaveTextContent('$999.99/month');
  });

  it('keeps the save button outside the link to the listing', () => {
    renderWithProviders(<PropertyCard property={createProperty()} />);

    expect(screen.getByRole('link')).not.toContainElement(
      screen.getByRole('button', { name: 'Save listing' })
    );
  });
});
