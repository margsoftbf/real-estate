import { ComponentProps } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { useRouter } from 'next/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createListing } from '@/test/factories';
import PropertyListContainer from './PropertyListContainer';

vi.mock('next/router', () => ({ useRouter: vi.fn() }));

const push = vi.fn();

const renderList = (
  overrides: Partial<ComponentProps<typeof PropertyListContainer>> = {}
) => {
  const props = {
    properties: [createListing()],
    isLoading: false,
    error: null,
    currentPage: 1,
    totalPages: 1,
    isFiltered: false,
    onDeleteProperty: vi.fn(),
    onPageChange: vi.fn(),
    onRetry: vi.fn(),
    ...overrides,
  };
  render(<PropertyListContainer {...props} />);
  return props;
};

describe('PropertyListContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter, { partial: true }).mockReturnValue({ push });
  });

  it('does not claim the list is empty while it loads', () => {
    renderList({ properties: [], isLoading: true });

    expect(screen.queryByText(/No properties found/)).not.toBeInTheDocument();
    expect(screen.queryByText(/not added any/)).not.toBeInTheDocument();
    expect(screen.queryByText('Add Property')).not.toBeInTheDocument();
  });

  it('shows the error instead of an empty list and lets the user retry', () => {
    const { onRetry } = renderList({ properties: [], error: 'Server is down' });

    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));

    expect(screen.getByText('Server is down')).toBeInTheDocument();
    expect(screen.queryByText(/No properties found/)).not.toBeInTheDocument();
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it.each([
    [false, /You have not added any listings yet/],
    [true, /No properties found matching your criteria/],
  ])(
    'explains an empty list and leads to the new listing form (filtered: %s)',
    (isFiltered, message) => {
      renderList({ properties: [], isFiltered });

      fireEvent.click(screen.getByRole('button', { name: 'Add Property' }));

      expect(screen.getByText(message)).toBeInTheDocument();
      expect(push).toHaveBeenCalledExactlyOnceWith('/landlord/add-listing');
    }
  );

  it('deletes the listing whose button was clicked', () => {
    const { onDeleteProperty } = renderList({
      properties: [
        createListing({ slug: 'first', title: 'First' }),
        createListing({ slug: 'second', title: 'Second' }),
      ],
    });

    fireEvent.click(screen.getAllByTitle('Delete Property')[1]);

    expect(onDeleteProperty).toHaveBeenCalledExactlyOnceWith(
      'second',
      'Second'
    );
  });

  it('moves to the page after the current one', () => {
    const { onPageChange } = renderList({ currentPage: 2, totalPages: 3 });

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));

    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(3);
  });
});
