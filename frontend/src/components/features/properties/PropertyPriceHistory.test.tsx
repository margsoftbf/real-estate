import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  PropertyPriceHistory as PriceHistoryEntry,
  PropertyType,
} from '@/types/properties/public-types';
import PropertyPriceHistory from './PropertyPriceHistory';

const renderHistory = (
  priceHistory?: PriceHistoryEntry[],
  type = PropertyType.RENT
) =>
  render(
    <PropertyPriceHistory
      price={1500}
      type={type}
      createdAt="2026-01-31T23:30:00.000Z"
      priceHistory={priceHistory}
    />
  );

const getRows = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      Array.from(row.children).map(({ textContent }) => textContent)
    );

describe('PropertyPriceHistory', () => {
  it('lists the newest price first and marks only it as current', () => {
    renderHistory([
      { price: 1200, date: '2026-02-10T00:00:00.000Z', reason: 'High demand' },
      { price: 1500, date: '2026-10-01T00:00:00.000Z' },
      { price: 1000, date: '2025-12-01T00:00:00.000Z', reason: 'Initial' },
    ]);

    expect(getRows()).toEqual([
      ['$1,500/month', '10/1/2026', '-', 'Current'],
      ['$1,200/month', '2/10/2026', 'High demand', 'Previous'],
      ['$1,000/month', '12/1/2025', 'Initial', 'Previous'],
    ]);
  });

  it.each([
    ['missing', undefined],
    ['empty', []],
  ])('shows the listing price when the history is %s', (_, priceHistory) => {
    renderHistory(priceHistory);

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByText('No price changes yet')).toBeInTheDocument();
    expect(screen.getByText('$1,500')).toHaveTextContent('$1,500/month');
    expect(screen.getByText('Listed 1/31/2026')).toBeInTheDocument();
  });

  it.each([
    ['with changes', [{ price: 1500, date: '2026-02-10T00:00:00.000Z' }]],
    ['without changes', []],
  ])('does not show a monthly price for a sale %s', (_, priceHistory) => {
    renderHistory(priceHistory, PropertyType.SELL);

    expect(screen.getByText('$1,500')).toBeInTheDocument();
    expect(screen.queryByText('/month')).not.toBeInTheDocument();
  });
});
