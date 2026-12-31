import Link from 'next/link';
import EditableInput from '@/components/common/EditableInput';
import AuthMessage from '@/components/login/AuthMessage';
import AuthSubmitButton from '@/components/login/AuthSubmitButton';
import { useResetPassword } from '@/hooks/auth';

const INVALID_LINK_MESSAGE = 'This link is no longer valid, request a new one';

const ResetPasswordForm = () => {
  const {
    register,
    errors,
    submit,
    isReadingLink,
    isLinkInvalid,
    isPending,
    isError,
    error,
  } = useResetPassword();

  if (isReadingLink) return null;

  if (isLinkInvalid) {
    return (
      <>
        <AuthMessage
          successMessage={null}
          isError
          errorMessage={INVALID_LINK_MESSAGE}
        />
        <p className="mt-6 text-center text-sm">
          <Link
            href="/forgot-password"
            className="font-medium text-primary-violet-dark hover:text-primary-violet underline"
          >
            Request a new link
          </Link>
        </p>
      </>
    );
  }

  return (
    <>
      <AuthMessage
        successMessage={null}
        isError={isError}
        errorMessage={error}
      />
      <form onSubmit={submit} noValidate className="mt-8 space-y-4">
        <EditableInput
          fieldName="password"
          label="New password"
          placeholder="Enter new password"
          type="password"
          autoComplete="new-password"
          required
          showPasswordToggle
          error={errors.password?.message}
          {...register('password')}
        />
        <EditableInput
          fieldName="confirmPassword"
          label="Confirm new password"
          placeholder="Confirm new password"
          type="password"
          autoComplete="new-password"
          required
          showPasswordToggle
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <AuthSubmitButton
          label="Change password"
          pendingLabel="Changing password..."
          isPending={isPending}
        />
      </form>
    </>
  );
};

export default ResetPasswordForm;
