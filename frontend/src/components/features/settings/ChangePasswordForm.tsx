import EditableInput from '@/components/common/EditableInput';
import Button from '@/components/ui/Button/Button';
import { useChangePassword } from '@/hooks/auth';

const FIELDS = [
  {
    name: 'currentPassword',
    label: 'Current password',
    autoComplete: 'current-password',
  },
  { name: 'password', label: 'New password', autoComplete: 'new-password' },
  {
    name: 'confirmPassword',
    label: 'Confirm new password',
    autoComplete: 'new-password',
  },
] as const;

const ChangePasswordForm = () => {
  const { register, errors, submit, isPending, error } = useChangePassword();

  return (
    <form
      onSubmit={submit}
      noValidate
      className="mt-6 space-y-4 rounded-md border border-purple-300 bg-white p-6"
    >
      <h2 className="text-body-lg font-bold text-primary-black">
        Change password
      </h2>
      <p className="text-sm text-gray-700">
        You will be signed out on every device.
      </p>
      {FIELDS.map(({ name, label, autoComplete }) => (
        <EditableInput
          key={name}
          fieldName={name}
          label={label}
          placeholder=""
          type="password"
          autoComplete={autoComplete}
          required
          showPasswordToggle
          error={errors[name]?.message}
          {...register(name)}
        />
      ))}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <Button type="submit" variant="outline" disabled={isPending}>
        {isPending ? 'Changing password...' : 'Change password'}
      </Button>
    </form>
  );
};

export default ChangePasswordForm;
