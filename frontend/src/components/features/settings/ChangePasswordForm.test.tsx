import { screen, waitFor } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { signOut } from 'next-auth/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi } from '@/lib/auth/api';
import { renderWithProviders } from '@/test/renderWithProviders';
import ChangePasswordForm from './ChangePasswordForm';

vi.mock('next-auth/react', () => ({ signOut: vi.fn(), useSession: vi.fn() }));
vi.mock('@/lib/auth/api', () => ({ authApi: { changePassword: vi.fn() } }));

const fillAndSubmit = async (confirmPassword = 'NewPassword1') => {
  await userEvent.type(screen.getByLabelText(/^Current/), 'OldPassword1');
  await userEvent.type(screen.getByLabelText(/^New/), 'NewPassword1');
  await userEvent.type(screen.getByLabelText(/^Confirm/), confirmPassword);
  await userEvent.click(
    screen.getByRole('button', { name: 'Change password' })
  );
};

describe('ChangePasswordForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    renderWithProviders(<ChangePasswordForm />);
  });

  it('changes the password and signs the user out', async () => {
    vi.mocked(authApi.changePassword).mockResolvedValue();

    await fillAndSubmit();

    expect(authApi.changePassword).toHaveBeenCalledWith({
      currentPassword: 'OldPassword1',
      password: 'NewPassword1',
    });
    await waitFor(() =>
      expect(signOut).toHaveBeenCalledWith({
        callbackUrl: '/login?message=password-changed',
      })
    );
  });

  it('says that the password is changed when signing out fails', async () => {
    vi.mocked(authApi.changePassword).mockResolvedValue();
    vi.mocked(signOut).mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await fillAndSubmit();

    expect(
      await screen.findByText(/^Your password was changed, but signing out/)
    ).toBeInTheDocument();
  });

  it('keeps the user signed in when the current password is wrong', async () => {
    vi.mocked(authApi.changePassword).mockRejectedValue({
      code: 60_004,
      message: 'The current password is wrong',
    });

    await fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The current password is wrong'
    );
    expect(signOut).not.toHaveBeenCalled();
  });

  it('does not send passwords that do not match', async () => {
    await fillAndSubmit('Different1');

    expect(await screen.findByText("Passwords don't match")).toBeVisible();
    expect(authApi.changePassword).not.toHaveBeenCalled();
  });
});
