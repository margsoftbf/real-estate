import Head from 'next/head';
import AppLayout from '@/components/layout/AppLayout';
import LandlordApplications from '@/components/features/applications/LandlordApplications';
import ErrorState from '@/components/shared/ErrorState';
import LoadingState from '@/components/shared/LoadingState';
import { useLandlordPage } from '@/hooks/auth/useLandlordPage';

const ApplicationsPage = () => {
  const { landlord, isLoading, isError, refetch } = useLandlordPage();

  if (isLoading) {
    return <LoadingState />;
  }

  if (isError) {
    return (
      <ErrorState error="Failed to load your account." onRetry={refetch} />
    );
  }

  if (!landlord) {
    return null;
  }

  return (
    <AppLayout userRole={landlord.role} userInfo={landlord}>
      <Head>
        <title>Applications | RentSmart</title>
      </Head>
      <LandlordApplications />
    </AppLayout>
  );
};

export default ApplicationsPage;
