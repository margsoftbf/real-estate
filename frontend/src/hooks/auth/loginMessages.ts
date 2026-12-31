export const REGISTERED_PATH = '/login?message=registration-success';
export const PASSWORD_CHANGED_PATH = '/login?message=password-changed';

const LOGIN_MESSAGES = new Map([
  [
    'registration-success',
    'Registration successful! Please sign in with your credentials.',
  ],
  ['password-changed', 'Password changed. Sign in with your new password.'],
]);

export const findLoginMessage = (code: string | string[] | undefined) =>
  typeof code === 'string' ? LOGIN_MESSAGES.get(code) : undefined;
