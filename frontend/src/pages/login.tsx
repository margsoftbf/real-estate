import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { useLogin } from '@/hooks/auth';
import { findLoginMessage } from '@/hooks/auth/loginMessages';
import { useToast } from '@/contexts/ToastContext';
import { LoginFormData, loginSchema } from '@/validation/loginValidation';
import AuthLayout from '@/components/login/AuthLayout';
import LoginForm from '@/components/login/LoginForm';
import AuthMessage from '@/components/login/AuthMessage';

const LoginPage = () => {
  const router = useRouter();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const { showError } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const loginMutation = useLogin();

  useEffect(() => {
    const message = findLoginMessage(router.query.message);

    if (message) {
      setSuccessMessage(message);
      router.replace('/login', undefined, { shallow: true });
    }
  }, [router]);

  useEffect(() => {
    if (loginMutation.isError) {
      showError(
        loginMutation.error?.message || 'Login failed. Please try again.'
      );
    }
  }, [loginMutation.isError, loginMutation.error, showError]);

  const onSubmit = (data: LoginFormData) => {
    loginMutation.mutate(data);
  };

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to access your account and manage your properties."
    >
      <AuthMessage
        successMessage={successMessage}
        isError={loginMutation.isError}
        errorMessage={loginMutation.error?.message}
      />

      <LoginForm
        onSubmit={onSubmit}
        register={register}
        handleSubmit={handleSubmit}
        errors={errors}
        isPending={loginMutation.isPending}
      />

      <p className="mt-6 text-center text-sm text-gray-600">
        Don&apos;t have an account?{' '}
        <Link
          href="/register"
          className="font-medium text-primary-violet-dark hover:text-primary-violet underline"
        >
          Sign up for free
        </Link>
      </p>
    </AuthLayout>
  );
};

export default LoginPage;
