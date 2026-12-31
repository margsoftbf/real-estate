import { act, renderHook } from '@testing-library/react';
import { useRouter } from 'next/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PropertyType } from '@/types/properties';
import { createProperty } from '@/test/factories';
import { usePropertyPage } from './usePropertyPage';
import { usePropertySearchWithURL } from './usePropertySearchWithURL';

vi.mock('next/router', () => ({ useRouter: vi.fn() }));
vi.mock('./usePropertiesQuery', () => ({
  usePropertySearch: () => ({ properties: [] }),
}));

const push = vi.fn();

const visit = (pathname: string, asPath: string) =>
  vi.mocked(useRouter, { partial: true }).mockReturnValue({
    isReady: true,
    pathname,
    asPath,
    query: {},
    push,
  });

const goBackFrom = (type: PropertyType) => {
  visit('/properties/[slug]', '/properties/flat');
  const { result } = renderHook(() =>
    usePropertyPage(createProperty({ type }))
  );
  act(() => result.current.handleBackToResults());
};

describe('usePropertyPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it('goes back to the last search of the same type with its filters', () => {
    visit('/rent', '/rent?page=3&city=Krakow');
    renderHook(() =>
      usePropertySearchWithURL({ type: 'rent', routePath: 'rent' })
    );

    goBackFrom(PropertyType.RENT);
    expect(push).toHaveBeenLastCalledWith('/rent?page=3&city=Krakow');

    goBackFrom(PropertyType.SELL);
    expect(push).toHaveBeenLastCalledWith('/buy');
  });
});
