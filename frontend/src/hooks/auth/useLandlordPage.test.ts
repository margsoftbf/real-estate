import { renderHook } from '@testing-library/react';
import { useRouter } from 'next/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRole } from '@/types/types';
import { useLandlordPage } from './useLandlordPage';
import { useUser } from './useUser';

vi.mock('next/router', () => ({ useRouter: vi.fn() }));
vi.mock('./useUser', () => ({ useUser: vi.fn() }));

const replace = vi.fn();

const renderFor = (
  role: UserRole | null,
  query: { isLoading?: boolean; error?: Error } = {}
) => {
  vi.mocked(useUser).mockReturnValue({
    data: role && { role },
    isLoading: false,
    ...query,
  } as ReturnType<typeof useUser>);
  return renderHook(() => useLandlordPage()).result.current;
};

describe('useLandlordPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter, { partial: true }).mockReturnValue({ replace });
  });

  it.each([UserRole.TENANT, UserRole.ADMIN])(
    'redirects the %s role and does not expose the user',
    (role) => {
      const { landlord } = renderFor(role);

      expect(replace).toHaveBeenCalledExactlyOnceWith('/dashboard');
      expect(landlord).toBeUndefined();
    }
  );

  it('lets a landlord stay', () => {
    const { landlord } = renderFor(UserRole.LANDLORD);

    expect(landlord).toEqual({ role: UserRole.LANDLORD });
    expect(replace).not.toHaveBeenCalled();
  });

  it('does not redirect before the user is known', () => {
    const { isLoading, isError } = renderFor(null, { isLoading: true });

    expect(isLoading).toBe(true);
    expect(isError).toBe(false);
    expect(replace).not.toHaveBeenCalled();
  });

  it.each([
    ['reports an error when there is no user to show', null, true],
    ['keeps the known user when a refresh fails', UserRole.LANDLORD, false],
  ])('%s', (_, role, expected) => {
    const { isError } = renderFor(role, { error: new Error('Server error') });

    expect(isError).toBe(expected);
  });
});
