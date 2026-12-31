import Head from 'next/head';
import SavedProperties from '@/components/features/saved-properties/SavedProperties';
import SavedSearches from '@/components/features/saved-searches/SavedSearches';
import AppLayout from '@/components/layout/AppLayout';
import ErrorState from '@/components/shared/ErrorState';
import LoadingState from '@/components/shared/LoadingState';
import { useUser } from '@/hooks/auth/useUser';

const SavedPage = () => {
  const { data: userInfo, isLoading, refetch } = useUser();

  if (isLoading) {
    return <LoadingState />;
  }

  if (!userInfo) {
    return (
      <ErrorState error="Failed to load your account." onRetry={refetch} />
    );
  }

  return (
    <AppLayout userRole={userInfo.role} userInfo={userInfo}>
      <Head>
        <title>Saved listings and searches | RentSmart</title>
      </Head>
      <SavedProperties />
      <SavedSearches />
    </AppLayout>
  );
};

export default SavedPage;
