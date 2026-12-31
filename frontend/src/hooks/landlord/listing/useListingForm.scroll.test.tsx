import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import EditableCitySearch from '@/components/common/EditableCitySearch';
import EditableInput from '@/components/common/EditableInput';
import { useListingForm } from './useListingForm';

const scrollIntoView = vi.fn();

const ListingForm = ({ errors }: { errors: Record<string, string> }) => {
  const { validationErrors, showValidationErrors, handlers } = useListingForm(
    {}
  );

  return (
    <>
      <EditableCitySearch
        label="City"
        onChange={handlers.handleCity}
        error={validationErrors.city}
      />
      <EditableInput
        fieldName="country"
        label="Country"
        placeholder="Country"
        type="text"
        error={validationErrors.country}
      />
      <button onClick={() => showValidationErrors({ ...errors })}>
        Submit
      </button>
    </>
  );
};

describe('useListingForm scrolling', () => {
  beforeEach(() => {
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  it('scrolls to an error on every failed submit', () => {
    render(<ListingForm errors={{ country: 'Country is required' }} />);

    fireEvent.click(screen.getByText('Submit'));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(
      screen.getByLabelText('Country')
    );

    fireEvent.click(screen.getByText('Submit'));
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
  });

  it('scrolls to the city field when it is the first error', () => {
    render(
      <ListingForm
        errors={{ country: 'Country is required', city: 'City is required' }}
      />
    );

    fireEvent.click(screen.getByText('Submit'));

    expect(scrollIntoView.mock.contexts[0]).toContainElement(
      screen.getByText('City is required')
    );
  });
});
