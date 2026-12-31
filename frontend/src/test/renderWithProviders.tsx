import { ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import ToastContainer from '@/components/ui/Toast/ToastContainer';
import { ToastProvider } from '@/contexts/ToastContext';

export const renderWithProviders = (ui: ReactElement) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 5 * 60 * 1000 } },
  });

  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        {ui}
        <ToastContainer />
      </ToastProvider>
    </QueryClientProvider>
  );
};
