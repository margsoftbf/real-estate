import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useToast } from '@/contexts/ToastContext';
import { useUpdateUser, useUser } from '@/hooks/auth/useUser';
import { useSettings } from './useSettings';

vi.mock('@/contexts/ToastContext', () => ({ useToast: vi.fn() }));
vi.mock('@/hooks/auth/useUser', () => ({
  useUser: vi.fn(),
  useUpdateUser: vi.fn(),
}));

const mutate = vi.fn();
const toast = { showSuccess: vi.fn(), showError: vi.fn() };
const user = {
  email: 'anna@example.com',
  firstName: 'Anna',
  lastName: null,
  marketingConsent: true,
};

const save = () => {
  const { result } = renderHook(() => useSettings());
  act(() => result.current.handleInputChange('city', 'Gdynia'));
  act(() => result.current.handleInputChange('marketingConsent', false));
  act(() => result.current.handleSaveChanges());

  return mutate.mock.calls[0];
};

describe('useSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useUser).mockReturnValue({ data: user } as ReturnType<
      typeof useUser
    >);
    vi.mocked(useUpdateUser).mockReturnValue({
      mutate,
    } as unknown as ReturnType<typeof useUpdateUser>);
    vi.mocked(useToast).mockReturnValue(
      toast as unknown as ReturnType<typeof useToast>
    );
  });

  it('saves the profile without the read-only email', () => {
    const [data] = save();

    expect(data).toEqual({
      firstName: 'Anna',
      lastName: '',
      phoneNumber: '',
      address: '',
      city: 'Gdynia',
      postalCode: '',
      marketingConsent: false,
    });
  });

  it('tells the user when saving fails', () => {
    const [, callbacks] = save();
    callbacks.onError();

    expect(toast.showError).toHaveBeenCalledTimes(1);
    expect(toast.showSuccess).not.toHaveBeenCalled();
  });
});
