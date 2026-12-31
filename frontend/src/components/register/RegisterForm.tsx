import EditableInput from '@/components/common/EditableInput';
import AuthSubmitButton from '@/components/login/AuthSubmitButton';
import { UserRole } from '@/types/types';
import { RegisterFormData } from '@/validation/registerValidation';
import {
  FieldErrors,
  UseFormHandleSubmit,
  UseFormRegister,
} from 'react-hook-form';

interface RegisterFormProps {
  onSubmit: (data: RegisterFormData) => void;
  register: UseFormRegister<RegisterFormData>;
  handleSubmit: UseFormHandleSubmit<RegisterFormData>;
  errors: FieldErrors<RegisterFormData>;
  isPending: boolean;
}

const ROLE_OPTIONS = [
  { role: UserRole.TENANT, label: 'Rent or buy' },
  { role: UserRole.LANDLORD, label: 'List properties' },
];

const RegisterForm = ({
  onSubmit,
  register,
  handleSubmit,
  errors,
  isPending,
}: RegisterFormProps) => {
  return (
    <form
      noValidate
      onSubmit={(e) => {
        handleSubmit(onSubmit)(e);
      }}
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

      <EditableInput
        fieldName="confirmPassword"
        label="Confirm Password"
        placeholder="Confirm password"
        type="password"
        required
        showPasswordToggle={true}
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />

      <fieldset>
        <legend className="block text-body-sm-medium text-primary-black mb-2">
          I want to
        </legend>
        <div className="grid grid-cols-2 gap-3">
          {ROLE_OPTIONS.map(({ role, label }) => (
            <label
              key={role}
              className="flex items-center gap-2 p-3 border border-purple-300 rounded-md text-sm text-gray-900 cursor-pointer has-checked:bg-purple-100 has-checked:border-primary-violet-dark"
            >
              <input
                type="radio"
                value={role}
                className="h-4 w-4 accent-primary-violet"
                {...register('role')}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg bg-gray-50">
        <input
          {...register('privacyConsent')}
          id="privacyConsent"
          type="checkbox"
          {...(errors.privacyConsent && {
            'aria-invalid': true,
            'aria-describedby': 'privacyConsent-error',
          })}
          className="mt-1 h-4 w-4 text-primary-violet focus:ring-primary-violet focus:ring-2 border-2 border-gray-300 rounded bg-white checked:bg-primary-violet checked:border-primary-violet"
        />
        <label
          htmlFor="privacyConsent"
          className="block text-sm text-gray-900 cursor-pointer"
        >
          <span className="font-medium">
            I agree to the Terms of Service and Privacy Policy
          </span>
          <br />
          <span className="text-xs text-gray-600">
            Required to create an account
          </span>
        </label>
      </div>
      {errors.privacyConsent && (
        <p id="privacyConsent-error" className="mt-1 text-sm text-red-600">
          {errors.privacyConsent.message}
        </p>
      )}

      <div className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg">
        <input
          {...register('marketingConsent')}
          id="marketingConsent"
          type="checkbox"
          className="mt-1 h-4 w-4 text-primary-violet focus:ring-primary-violet focus:ring-2 border-2 border-gray-300 rounded bg-white checked:bg-primary-violet checked:border-primary-violet"
        />
        <label
          htmlFor="marketingConsent"
          className="block text-sm text-gray-900 cursor-pointer"
        >
          <span className="font-medium">
            Send me marketing emails and updates
          </span>
          <br />
          <span className="text-xs text-gray-600">
            Optional - you can unsubscribe anytime
          </span>
        </label>
      </div>

      <AuthSubmitButton
        label="Sign up"
        pendingLabel="Creating account..."
        isPending={isPending}
      />
    </form>
  );
};

export default RegisterForm;
