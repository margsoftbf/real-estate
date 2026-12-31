import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import EditableCitySearch from './EditableCitySearch';

describe('EditableCitySearch', () => {
  it('connects the label with the field', () => {
    render(
      <EditableCitySearch label="City" value="Krakow" onChange={vi.fn()} />
    );

    expect(screen.getByLabelText('City')).toHaveValue('Krakow');
  });

  it('describes the field with its error', () => {
    render(
      <EditableCitySearch
        label="City"
        error="City is required"
        onChange={vi.fn()}
      />
    );

    expect(screen.getByLabelText('City')).toBeInvalid();
    expect(screen.getByLabelText('City')).toHaveAccessibleDescription(
      'City is required'
    );
  });
});
