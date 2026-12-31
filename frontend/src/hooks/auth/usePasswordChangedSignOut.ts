import { signOut } from 'next-auth/react';
import { useToast } from '@/contexts/ToastContext';
import { PASSWORD_CHANGED_PATH } from './loginMessages';

export const usePasswordChangedSignOut = () => {
  const { showError } = useToast();

  return async () => {
    try {
      await signOut({ callbackUrl: PASSWORD_CHANGED_PATH });
    } catch {
      showError(
        'Your password was changed, but signing out failed. Reload the page and sign in with the new password.'
      );
    }
  };
};
