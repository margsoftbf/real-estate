import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PropertyFeaturesSection from './PropertyFeaturesSection';

describe('PropertyFeaturesSection', () => {
  it.each([
    ['', undefined],
    ['1999', 1999],
  ])('passes the year "%s" as %s', (value, year) => {
    const onFeatureChange = vi.fn();
    render(
      <PropertyFeaturesSection
        features={{ yearBuilt: 2020 }}
        validationErrors={{}}
        onFeatureChange={onFeatureChange}
      />
    );

    fireEvent.change(screen.getByLabelText('Year Built'), {
      target: { value },
    });

    expect(onFeatureChange).toHaveBeenCalledExactlyOnceWith('yearBuilt', year);
  });
});
