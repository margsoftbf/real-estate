import Head from 'next/head';
import AuthLayout from '@/components/login/AuthLayout';
import ResetPasswordForm from '@/components/login/ResetPasswordForm';

const ResetPasswordPage = () => (
  <AuthLayout
    title="Set a new password"
    description="You will use it the next time you sign in."
  >
    <Head>
      <title>Set a new password | RentSmart</title>
      <meta name="robots" content="noindex, nofollow" />
    </Head>
    <ResetPasswordForm />
  </AuthLayout>
);

export default ResetPasswordPage;
