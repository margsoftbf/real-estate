import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toModalFilters } from '@/lib/properties/filters';
import FilterModal from './FilterModal';

const onApplyFilters = vi.fn();
const onClose = vi.fn();

const renderModal = (filters = toModalFilters({})) =>
  render(
    <FilterModal
      isOpen
      onClose={onClose}
      filters={filters}
      onApplyFilters={onApplyFilters}
    />
  );

const clickToggle = (group: string, choice: string) =>
  fireEvent.click(
    within(screen.getByRole('group', { name: group })).getByText(choice)
  );

describe('FilterModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('applies the changed fields and keeps the rest', () => {
    renderModal(toModalFilters({ city: 'Krakow' }));

    fireEvent.change(screen.getByPlaceholderText('Min Price'), {
      target: { value: '500' },
    });
    clickToggle('Garage', 'Yes');
    clickToggle('Dishwasher', 'No');
    fireEvent.click(screen.getByText('Apply Filters'));

    expect(onApplyFilters).toHaveBeenCalledWith(
      toModalFilters({
        city: 'Krakow',
        minPrice: 500,
        garage: true,
        dishwasher: false,
      })
    );
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('returns a toggle to "Any" when the active choice is clicked again', () => {
    renderModal(toModalFilters({ garage: true }));

    clickToggle('Garage', 'Yes');
    fireEvent.click(screen.getByText('Apply Filters'));

    expect(onApplyFilters).toHaveBeenCalledWith(toModalFilters({}));
  });

  it('clears the form without applying it', () => {
    renderModal(toModalFilters({ city: 'Krakow', garage: true }));

    fireEvent.click(screen.getByText('Clear All'));

    expect(screen.getByPlaceholderText('Enter city name')).toHaveValue('');
    expect(onApplyFilters).not.toHaveBeenCalled();
  });
});
