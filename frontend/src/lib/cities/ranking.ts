import type { CityResult } from './search';

const MAX_SUGGESTIONS = 6;
const HIGH_IMPORTANCE = 0.6;
const MEDIUM_IMPORTANCE = 0.4;
const RELEVANT_TYPES = ['city', 'town', 'administrative'];
const TYPE_PRIORITY = new Map([
  ['city', 2],
  ['town', 1],
]);

export const getCityName = (result: CityResult): string =>
  result.display_name.split(',')[0].trim();

const getNormalizedName = (result: CityResult): string =>
  getCityName(result).toLowerCase();

const removeDuplicates = (results: CityResult[]): CityResult[] =>
  results.filter(
    (result, index) =>
      index ===
      results.findIndex(
        (other) =>
          other.place_id === result.place_id ||
          getNormalizedName(other) === getNormalizedName(result)
      )
  );

const isRelevant = (result: CityResult, term: string): boolean => {
  const name = getNormalizedName(result);

  if (name.startsWith(term)) {
    return true;
  }

  if (result.display_name.toLowerCase().includes('village')) {
    return false;
  }

  return (
    RELEVANT_TYPES.includes(result.type) ||
    result.importance > HIGH_IMPORTANCE ||
    (result.importance > MEDIUM_IMPORTANCE && name.includes(term))
  );
};

const getMatchPriority = (result: CityResult, term: string): number => {
  const name = getNormalizedName(result);

  if (name === term) {
    return 2;
  }

  return name.startsWith(term) ? 1 : 0;
};

const getTypePriority = (result: CityResult): number =>
  TYPE_PRIORITY.get(result.type) ?? 0;

export const rankCityResults = (
  results: CityResult[],
  query: string
): CityResult[] => {
  const term = query.toLowerCase();

  return removeDuplicates(results)
    .filter((result) => isRelevant(result, term))
    .sort(
      (a, b) =>
        getMatchPriority(b, term) - getMatchPriority(a, term) ||
        getTypePriority(b) - getTypePriority(a) ||
        (b.importance || 0) - (a.importance || 0)
    )
    .slice(0, MAX_SUGGESTIONS);
};
