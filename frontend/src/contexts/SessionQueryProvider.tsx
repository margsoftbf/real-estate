import { ReactNode, useState } from 'react';
import { useSession } from 'next-auth/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => {
          if (
            error &&
            typeof error === 'object' &&
            'code' in error &&
            error.code === 401
          ) {
            return false;
          }
          return failureCount < 3;
        },
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
      },
    },
  });

interface ProviderProps {
  children: ReactNode;
}

const FreshQueryProvider = ({ children }: ProviderProps) => {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

export const SessionQueryProvider = ({ children }: ProviderProps) => {
  const email = useSession().data?.user?.email;
  const [lastUser, setLastUser] = useState({ email, changes: 0 });

  // A session that only ends keeps the page, so a lost connection does not erase a half-filled form.
  if (email && email !== lastUser.email) {
    setLastUser({
      email,
      changes: lastUser.email ? lastUser.changes + 1 : lastUser.changes,
    });
  }

  // The new key also resets forms, which a cleared cache alone would leave filled.
  return (
    <FreshQueryProvider key={lastUser.changes}>{children}</FreshQueryProvider>
  );
};
