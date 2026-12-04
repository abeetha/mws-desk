import { QueryClient } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '@/app/AppProviders';
import type { AuthenticatedUserResponse } from '@/types/api';

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  initialEntries?: string[];
  queryClient?: QueryClient;
  initialUser?: AuthenticatedUserResponse | null;
  initialAccessToken?: string | null;
}

export function renderWithProviders(
  ui: ReactElement,
  {
    initialEntries = ['/'],
    queryClient = createTestQueryClient(),
    initialUser = null,
    initialAccessToken = null,
    ...renderOptions
  }: CustomRenderOptions = {}
) {
  const token = initialAccessToken ?? (initialUser ? 'test-in-memory-jwt' : null);

  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <MemoryRouter initialEntries={initialEntries}>
        <AppProviders
          queryClient={queryClient}
          initialUser={initialUser}
          initialAccessToken={token}
        >
          {children}
        </AppProviders>
      </MemoryRouter>
    );
  }

  return {
    queryClient,
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
  };
}
