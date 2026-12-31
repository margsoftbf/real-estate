import { PaginateQuery } from 'nestjs-paginate';
import { PropertyType } from '../properties/entities/property.entity';
import { SearchPage } from './entities/saved-search.entity';

const RANGE_PATTERN = /^(min|max)([A-Z])(\w*)$/;
const TOP_LEVEL_FILTERS = new Set(['city', 'isPopular']);

export const PAGE_PROPERTY_TYPES: Record<SearchPage, PropertyType> = {
  [SearchPage.RENT]: PropertyType.RENT,
  [SearchPage.BUY]: PropertyType.SELL,
};

/** Reads the address of a search page, such as city=Krakow&maxPrice=2000, as an API query. */
export const toPaginateQuery = (queryString: string): PaginateQuery => {
  const params = new URLSearchParams(queryString);
  const search = params.get('search') ?? undefined;
  const filter: Record<string, string | string[]> = {};
  const price: string[] = [];
  params.delete('search');

  for (const [key, value] of params) {
    const [, bound, firstLetter, rest] = RANGE_PATTERN.exec(key) ?? [];

    if (!bound) {
      filter[TOP_LEVEL_FILTERS.has(key) ? key : `features.${key}`] = value;
      continue;
    }

    const field = `${firstLetter.toLowerCase()}${rest}`;
    const operator = bound === 'min' ? '$gte' : '$lte';

    if (field === 'price') {
      price.push(`${operator}:${value}`);
    } else {
      filter[`features.${field}${operator}`] = value;
    }
  }

  return { path: '', search, filter: { ...filter, price } };
};
