import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PropertyType } from '@/types/properties/public-types';
import PropertyTypeTabs from './PropertyTypeTabs';

describe('PropertyTypeTabs', () => {
  it.each([
    ['All Properties', 5, 'all'],
    ['For Rent', 3, PropertyType.RENT],
    ['For Sale', 0, PropertyType.SELL],
  ])('shows the count of "%s" and selects it', (label, count, tab) => {
    const onTabChange = vi.fn();
    render(
      <PropertyTypeTabs
        totalCount={5}
        rentCount={3}
        saleCount={0}
        activeTab="all"
        onTabChange={onTabChange}
      />
    );

    const button = screen.getByRole('button', { name: new RegExp(label) });
    fireEvent.click(button);

    expect(button).toHaveTextContent(`${label}${count}`);
    expect(onTabChange).toHaveBeenCalledExactlyOnceWith(tab);
  });
});
