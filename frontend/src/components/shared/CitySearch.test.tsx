import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CityResult, searchCities } from '@/lib/cities/search';
import CitySearch from './CitySearch';

vi.mock('@/lib/cities/search', () => ({ searchCities: vi.fn() }));

const createCity = (name: string): CityResult => ({
  display_name: `${name}, Poland`,
  lat: '50.06',
  lon: '19.94',
  place_id: name.length,
  type: 'city',
  importance: 0.7,
});

const typeQuery = async (query: string) => {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: query } });
  await act(() => vi.advanceTimersByTimeAsync(300));
};

describe('CitySearch', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(searchCities).mockReset().mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('passes the selected city with its coordinates', async () => {
    const onChange = vi.fn();
    vi.mocked(searchCities).mockResolvedValue([createCity('Krakow')]);
    render(<CitySearch onChange={onChange} />);

    await typeQuery('kra');
    fireEvent.click(screen.getByText('Krakow'));

    expect(onChange).toHaveBeenCalledWith('Krakow', { lat: 50.06, lng: 19.94 });
    expect(screen.queryByText('Krakow, Poland')).not.toBeInTheDocument();
  });

  it('ignores a slow response to an older query', async () => {
    let resolveFirst: (cities: CityResult[]) => void = () => undefined;
    vi.mocked(searchCities)
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveFirst = resolve;
        })
      )
      .mockResolvedValueOnce([createCity('Gdansk')]);
    render(<CitySearch onChange={vi.fn()} />);

    await typeQuery('kra');
    await typeQuery('gda');
    await act(async () => resolveFirst([createCity('Krakow')]));

    expect(screen.getByText('Gdansk')).toBeInTheDocument();
    expect(screen.queryByText('Krakow')).not.toBeInTheDocument();
  });

  it('replaces old suggestions when the next query finds nothing', async () => {
    vi.mocked(searchCities)
      .mockResolvedValueOnce([createCity('Krakow')])
      .mockResolvedValueOnce([]);
    render(<CitySearch onChange={vi.fn()} />);

    await typeQuery('kra');
    await typeQuery('kraxyz');

    expect(screen.queryByText('Krakow')).not.toBeInTheDocument();
    expect(screen.getByText('No cities found')).toBeInTheDocument();
  });

  it('stays closed when the user clicks away before the response', async () => {
    let resolveSearch: (cities: CityResult[]) => void = () => undefined;
    vi.mocked(searchCities).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveSearch = resolve;
      })
    );
    render(<CitySearch onChange={vi.fn()} />);

    await typeQuery('kra');
    fireEvent.blur(screen.getByRole('textbox'));
    await act(async () => resolveSearch([createCity('Krakow')]));

    expect(screen.queryByText('Krakow')).not.toBeInTheDocument();
  });

  it('passes a typed city without coordinates when the field loses focus', async () => {
    const onChange = vi.fn();
    render(<CitySearch value="Krakow" onChange={onChange} />);

    await typeQuery('Gdansk ');
    fireEvent.blur(screen.getByRole('textbox'));

    expect(onChange).toHaveBeenCalledExactlyOnceWith('Gdansk');
  });

  it('lets the keyboard move from the field to a suggestion', async () => {
    const onChange = vi.fn();
    vi.mocked(searchCities).mockResolvedValue([createCity('Krakow')]);
    render(<CitySearch onChange={onChange} />);

    await typeQuery('kra');
    const suggestion = screen.getByRole('button', { name: /Krakow/ });
    fireEvent.blur(screen.getByRole('textbox'), { relatedTarget: suggestion });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(suggestion);
    expect(onChange).toHaveBeenCalledExactlyOnceWith('Krakow', {
      lat: 50.06,
      lng: 19.94,
    });
  });

  it('passes a typed city on Enter', async () => {
    const onChange = vi.fn();
    render(<CitySearch onChange={onChange} />);

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Gdansk' },
    });
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });

    expect(onChange).toHaveBeenCalledExactlyOnceWith('Gdansk');
  });

  it.each(['Krakow', 'Krakow '])(
    'does not report a change when "%s" stays the same',
    (city) => {
      const onChange = vi.fn();
      render(<CitySearch value={city} onChange={onChange} />);

      fireEvent.blur(screen.getByRole('textbox'));

      expect(onChange).not.toHaveBeenCalled();
    }
  );

  it('does not search for a single character', async () => {
    render(<CitySearch onChange={vi.fn()} />);

    await typeQuery('k');

    expect(searchCities).not.toHaveBeenCalled();
  });
});
