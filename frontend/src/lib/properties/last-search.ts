import { PropertySearchType } from './query';

const getKey = (type: PropertySearchType) => `last-search-${type}`;

// Storage can be turned off in the browser, and the search works without it.
export const rememberSearch = (type: PropertySearchType, path: string) => {
  try {
    sessionStorage.setItem(getKey(type), path);
  } catch {
    return;
  }
};

export const findLastSearch = (type: PropertySearchType): string | null => {
  try {
    return sessionStorage.getItem(getKey(type));
  } catch {
    return null;
  }
};
