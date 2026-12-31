import Head from 'next/head';
import AdminListings from '@/components/features/admin/AdminListings';
import AppLayout from '@/components/layout/AppLayout';
import ErrorState from '@/components/shared/ErrorState';
import LoadingState from '@/components/shared/LoadingState';
import { useRolePage } from '@/hooks/auth/useRolePage';
import { UserRole } from '@/types/types';

const AdminListingsPage = () => {
  const { user, isLoading, isError, refetch } = useRolePage(UserRole.ADMIN);

  if (isLoading) {
    return <LoadingState />;
  }

  if (isError) {
    return (
      <ErrorState error="Failed to load your account." onRetry={refetch} />
    );
  }

  if (!user) {
    return null;
  }

  return (
    <AppLayout userRole={user.role} userInfo={user}>
      <Head>
        <title>Listings | RentSmart</title>
      </Head>
      <AdminListings />
    </AppLayout>
  );
};

export default AdminListingsPage;
