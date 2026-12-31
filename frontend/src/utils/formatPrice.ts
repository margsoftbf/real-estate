const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
});

export const formatPrice = (price: number | string): string =>
  priceFormatter.format(Number(price));
