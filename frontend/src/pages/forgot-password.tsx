import Head from 'next/head';
import Link from 'next/link';
import AuthLayout from '@/components/login/AuthLayout';
import ForgotPasswordForm from '@/components/login/ForgotPasswordForm';

const ForgotPasswordPage = () => (
  <AuthLayout
    title="Forgot your password?"
    description="Enter your email and we will send you a link to set a new one."
  >
    <Head>
      <title>Forgot password | RentSmart</title>
      <meta name="robots" content="noindex, nofollow" />
    </Head>
    <ForgotPasswordForm />
    <p className="mt-6 text-center text-sm text-gray-600">
      Remember your password?{' '}
      <Link
        href="/login"
        className="font-medium text-primary-violet-dark hover:text-primary-violet underline"
      >
        Login
      </Link>
    </p>
  </AuthLayout>
);

export default ForgotPasswordPage;
