import Link from 'next/link';
import Head from 'next/head';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRegister } from '@/hooks/auth';
import {
  RegisterFormData,
  registerSchema,
} from '@/validation/registerValidation';
import { UserRole } from '@/types/types';
import AuthLayout from '@/components/login/AuthLayout';
import AuthMessage from '@/components/login/AuthMessage';
import RegisterForm from '@/components/register/RegisterForm';

const RegisterPage = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: UserRole.LANDLORD,
      privacyConsent: false,
      marketingConsent: false,
    },
  });

  const registerMutation = useRegister();

  const onSubmit = (data: RegisterFormData) => {
    const payload = {
      email: data.email,
      password: data.password,
      role: data.role,
      privacyConsent: data.privacyConsent,
      marketingConsent: data.marketingConsent || false,
    };

    registerMutation.mutate(payload);
  };

  return (
    <>
      <Head>
        <title>Sign Up | Create Account | RentSmart</title>
        <meta
          name="description"
          content="Create a RentSmart account to list properties for rent or sale, or to apply for one."
        />
        <meta
          name="keywords"
          content="sign up, register, create account, property manager registration, landlord account, RentSmart"
        />
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <AuthLayout
        title="Create your account"
        description="List properties or apply for one."
      >
        <AuthMessage
          successMessage={null}
          isError={registerMutation.isError}
          errorMessage={registerMutation.error?.message}
        />

        <RegisterForm
          onSubmit={onSubmit}
          register={register}
          handleSubmit={handleSubmit}
          errors={errors}
          isPending={registerMutation.isPending}
        />

        <p className="mt-8 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-medium text-primary-violet-dark hover:text-primary-violet underline"
          >
            Login
          </Link>
        </p>
      </AuthLayout>
    </>
  );
};

export default RegisterPage;
