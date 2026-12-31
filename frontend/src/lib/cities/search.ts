import { rankCityResults } from './ranking';

export interface CityResult {
  display_name: string;
  lat: string;
  lon: string;
  place_id: number;
  type: string;
  importance: number;
}

const SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
const COUNTRY_CODES =
  'US,CA,GB,DE,FR,ES,IT,NL,BE,AT,CH,SE,NO,DK,FI,IE,PT,PL,CZ,HU,SK,SI,HR,BG,RO,GR,LT,LV,EE,LU,MT,CY';

export const searchCities = async (query: string): Promise<CityResult[]> => {
  const params = new URLSearchParams({
    q: query,
    format: 'json',
    limit: '8',
    addressdetails: '1',
    countrycodes: COUNTRY_CODES,
    class: 'place',
    'accept-language': 'en',
  });
  const response = await fetch(`${SEARCH_URL}?${params}`, {
    headers: { 'Accept-Language': 'en' },
  });

  if (!response.ok) {
    throw new Error(`City search failed with status ${response.status}`);
  }

  const results: CityResult[] = await response.json();

  return rankCityResults(results, query);
};
