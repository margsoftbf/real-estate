import { useCallback, useEffect, useRef, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { getCityName } from '@/lib/cities/ranking';
import { CityResult, searchCities } from '@/lib/cities/search';

interface CitySearchProps {
  inputId?: string;
  errorId?: string;
  value?: string;
  onChange: (city: string, coordinates?: { lat: number; lng: number }) => void;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  showSearchIcon?: boolean;
}

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 300;

export const CitySearch = ({
  inputId,
  errorId,
  value = '',
  onChange,
  placeholder = 'Search for a city...',
  className = '',
  inputClassName = '',
  showSearchIcon = true,
}: CitySearchProps) => {
  const [searchTerm, setSearchTerm] = useState(value);
  const [suggestions, setSuggestions] = useState<CityResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const latestSearchRef = useRef(0);

  const cancelSearch = useCallback(() => {
    latestSearchRef.current += 1;
    setIsLoading(false);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
  }, []);

  useEffect(() => {
    setSearchTerm(value);
  }, [value]);

  useEffect(() => cancelSearch, [cancelSearch]);

  const loadSuggestions = async (query: string) => {
    if (query.length < MIN_QUERY_LENGTH) {
      setSuggestions([]);
      return;
    }

    const searchId = latestSearchRef.current;
    const isLatest = () => latestSearchRef.current === searchId;

    setIsLoading(true);
    try {
      const cities = await searchCities(query);

      if (isLatest()) {
        setSuggestions(cities);
        setIsOpen(true);
      }
    } catch {
      if (isLatest()) {
        setSuggestions([]);
      }
    } finally {
      if (isLatest()) {
        setIsLoading(false);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchTerm(query);
    cancelSearch();
    debounceRef.current = setTimeout(() => loadSuggestions(query), DEBOUNCE_MS);
  };

  const commitTypedCity = () => {
    const city = searchTerm.trim();
    cancelSearch();
    setIsOpen(false);

    if (city !== value.trim()) {
      onChange(city);
    }
  };

  const handleBlur = (e: React.FocusEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      commitTypedCity();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      commitTypedCity();
    }
  };

  const keepInputFocused = (e: React.MouseEvent) => e.preventDefault();

  const handleSuggestionSelect = (suggestion: CityResult) => {
    const cityName = getCityName(suggestion);
    cancelSearch();
    setSearchTerm(cityName);
    onChange(cityName, {
      lat: parseFloat(suggestion.lat),
      lng: parseFloat(suggestion.lon),
    });
    setIsOpen(false);
    setSuggestions([]);
  };

  const formatDisplayName = (displayName: string) => {
    const parts = displayName.split(',');
    return parts.slice(0, 3).join(', ');
  };

  const defaultInputStyles =
    'w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-violet focus:border-transparent outline-none';

  return (
    <div
      className={`relative overflow-visible ${className}`}
      style={{ zIndex: 50 }}
      onBlur={handleBlur}
    >
      <div className="relative">
        {showSearchIcon && (
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4 z-10" />
        )}
        <input
          id={inputId}
          aria-invalid={errorId ? true : undefined}
          aria-describedby={errorId}
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={
            inputClassName ||
            (showSearchIcon
              ? defaultInputStyles
              : defaultInputStyles.replace('pl-10', 'pl-3'))
          }
          onFocus={() => {
            if (suggestions.length > 0) {
              setIsOpen(true);
            }
          }}
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 z-10">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-violet"></div>
          </div>
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <div
          onMouseDown={keepInputFocused}
          className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-2xl max-h-96 overflow-y-auto backdrop-blur-sm"
        >
          {suggestions.map((suggestion) => (
            <button
              key={suggestion.place_id}
              type="button"
              onClick={() => handleSuggestionSelect(suggestion)}
              className="w-full px-4 py-3 text-left hover:bg-gray-50 hover:bg-opacity-80 flex items-center space-x-3 transition-colors duration-200 first:rounded-t-xl last:rounded-b-xl cursor-pointer"
            >
              <MapPin className="h-4 w-4 text-gray-400 flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="font-medium text-gray-900 truncate">
                  {getCityName(suggestion)}
                </div>
                <div className="text-sm text-gray-500 truncate">
                  {formatDisplayName(suggestion.display_name)}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {isOpen &&
        suggestions.length === 0 &&
        searchTerm.length > 1 &&
        !isLoading && (
          <div className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-2xl">
            <div className="px-4 py-3 text-gray-500 text-center">
              No cities found
            </div>
          </div>
        )}
    </div>
  );
};

export default CitySearch;
