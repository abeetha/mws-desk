import { CssBaseline, ThemeProvider } from '@mui/material';
import type { QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { NotificationProvider } from '@/app/NotificationProvider';
import { QueryProvider } from '@/app/QueryProvider';
import { mwsTheme } from '@/app/theme';
import { AuthProvider } from '@/features/auth/AuthContext';
import type { AuthenticatedUserResponse } from '@/types/api';

interface AppProvidersProps {
  children: ReactNode;
  queryClient?: QueryClient;
  initialUser?: AuthenticatedUserResponse | null;
  initialAccessToken?: string | null;
}

export function AppProviders({
  children,
  queryClient,
  initialUser = null,
  initialAccessToken = null,
}: AppProvidersProps) {
  return (
    <ThemeProvider theme={mwsTheme}>
      <CssBaseline />
      <QueryProvider client={queryClient}>
        <NotificationProvider>
          <AuthProvider initialUser={initialUser} initialAccessToken={initialAccessToken}>
            {children}
          </AuthProvider>
        </NotificationProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
