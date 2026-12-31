import { Property, PropertyPriceHistory } from './entities/property.entity';

export const appendPriceChange = (
  { price: currentPrice, priceHistory }: Property,
  newPrice: number | undefined,
  reason: string,
): PropertyPriceHistory[] | undefined => {
  if (newPrice === undefined || newPrice === Number(currentPrice)) {
    return undefined;
  }

  return [
    ...(priceHistory ?? []),
    { price: newPrice, date: new Date(), reason },
  ];
};
