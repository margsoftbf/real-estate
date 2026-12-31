import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import LoginPage from '@/pages/login';
import RegisterPage from '@/pages/register';
import { renderWithProviders } from '@/test/renderWithProviders';

vi.mock('@/components/features/landing/Header', () => ({
  default: () => null,
}));
vi.mock('@/components/login/PropertyLoginSidebar', () => ({
  default: () => null,
}));

const submitEmptyForm = (buttonName: string) =>
  fireEvent.click(screen.getByRole('button', { name: buttonName }));

const expectFieldError = async (label: string | RegExp, message: string) => {
  await waitFor(() =>
    expect(screen.getByLabelText(label)).toHaveAccessibleDescription(message)
  );
  expect(screen.getByLabelText(label)).toBeInvalid();
};

describe('errors of the sign-in forms', () => {
  it('describes the fields of the login form', async () => {
    renderWithProviders(<LoginPage />);
    submitEmptyForm('Login');

    await expectFieldError('Email', 'Email is required');
    await expectFieldError('Password', 'Password is required');
  });

  it('describes the fields of the registration form', async () => {
    renderWithProviders(<RegisterPage />);
    submitEmptyForm('Sign up');

    await expectFieldError('Email', 'Email is required');
    await expectFieldError(
      'Password',
      'Password must be at least 6 characters'
    );
    await expectFieldError('Confirm Password', 'Please confirm your password');
    await expectFieldError(
      /^I agree to the Terms/,
      'You must accept the privacy policy'
    );
  });
});
