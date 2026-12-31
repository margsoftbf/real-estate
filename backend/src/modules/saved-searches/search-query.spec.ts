import { toPaginateQuery } from './search-query';

describe('toPaginateQuery', () => {
  it('maps every kind of page parameter to an API filter', () => {
    const query = toPaginateQuery(
      'search=sea+view&city=Krak%C3%B3w&minPrice=500&maxPrice=2000&minBedrooms=2&balcony=true',
    );

    expect(query).toEqual({
      path: '',
      search: 'sea view',
      filter: {
        city: 'Kraków',
        price: ['$gte:500', '$lte:2000'],
        'features.bedrooms$gte': '2',
        'features.balcony': 'true',
      },
    });
  });

  it('accepts a search without filters', () => {
    expect(toPaginateQuery('')).toEqual({
      path: '',
      search: undefined,
      filter: { price: [] },
    });
  });
});
