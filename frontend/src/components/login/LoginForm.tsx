import Link from 'next/link';
import EditableInput from '@/components/common/EditableInput';
import AuthSubmitButton from '@/components/login/AuthSubmitButton';
import { LoginFormData } from '@/validation/loginValidation';
import {
  FieldErrors,
  UseFormHandleSubmit,
  UseFormRegister,
} from 'react-hook-form';

interface LoginFormProps {
  onSubmit: (data: LoginFormData) => void;
  register: UseFormRegister<LoginFormData>;
  handleSubmit: UseFormHandleSubmit<LoginFormData>;
  errors: FieldErrors<LoginFormData>;
  isPending: boolean;
}

const LoginForm = ({
  onSubmit,
  register,
  handleSubmit,
  errors,
  isPending,
}: LoginFormProps) => {
  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="mt-8 space-y-4"
    >
      <EditableInput
        fieldName="email"
        label="Email"
        placeholder="hi@example.com"
        type="email"
        required
        error={errors.email?.message}
        {...register('email')}
      />

      <div>
        <EditableInput
          fieldName="password"
          label="Password"
          placeholder="Enter password"
          type="password"
          required
          showPasswordToggle={true}
          error={errors.password?.message}
          {...register('password')}
        />
        <div className="mt-2 text-right">
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-primary-violet-dark hover:text-primary-violet underline"
          >
            Forgot password?
          </Link>
        </div>
      </div>

      <AuthSubmitButton
        label="Login"
        pendingLabel="Signing in..."
        isPending={isPending}
      />
    </form>
  );
};

export default LoginForm;
