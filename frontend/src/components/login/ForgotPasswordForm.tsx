import EditableInput from '@/components/common/EditableInput';
import AuthMessage from '@/components/login/AuthMessage';
import AuthSubmitButton from '@/components/login/AuthSubmitButton';
import { useForgotPassword } from '@/hooks/auth';

const SENT_MESSAGE =
  'If an account exists for this address, we sent a link to it.';

const ForgotPasswordForm = () => {
  const { register, errors, submit, isPending, isSent, isError, error } =
    useForgotPassword();

  if (isSent) {
    return <AuthMessage successMessage={SENT_MESSAGE} isError={false} />;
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
          fieldName="email"
          label="Email"
          placeholder="hi@example.com"
          type="email"
          autoComplete="email"
          required
          error={errors.email?.message}
          {...register('email')}
        />
        <AuthSubmitButton
          label="Send link"
          pendingLabel="Sending..."
          isPending={isPending}
        />
      </form>
    </>
  );
};

export default ForgotPasswordForm;
