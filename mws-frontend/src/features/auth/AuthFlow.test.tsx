import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { authApi } from '@/api/authApi';
import { dashboardApi } from '@/api/dashboardApi';
import { ApiClientError } from '@/api/errors';
import { ticketsApi } from '@/api/ticketsApi';
import { tokenStore } from '@/api/tokenStore';
import { AppRoutes } from '@/app/AppRouter';
import {
  acmeAdminUser,
  acmeDashboardMetrics,
  acmeRequesterUser,
  buildTicket,
  buildTicketPage,
  createLoginResponse,
} from '@/test/fixtures';
import { createTestQueryClient, renderWithProviders } from '@/test/testUtils';

describe('Authentication, Protected Routes, and Tenant Cache Isolation', () => {
  it('validates required Tenant Slug, Email, and Password on login', async () => {
    const user = userEvent.setup();
    const loginSpy = vi.spyOn(authApi, 'login');

    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Tenant slug is required.')).toBeInTheDocument();
    expect(screen.getByText('Email is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
    expect(loginSpy).not.toHaveBeenCalled();

    // Invalid email format rejected
    await user.type(screen.getByLabelText(/tenant slug/i), 'acme');
    await user.type(screen.getByLabelText(/email/i), 'not-an-email');
    await user.type(screen.getByLabelText(/^password$/i), 'Secret123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
    expect(loginSpy).not.toHaveBeenCalled();
  });

  it('logs in via /auth/login -> /auth/me, keeps JWT strictly in memory, and navigates to dashboard', async () => {
    const user = userEvent.setup();
    const loginResp = createLoginResponse(acmeAdminUser);

    vi.spyOn(authApi, 'login').mockResolvedValueOnce(loginResp);
    const meSpy = vi.spyOn(authApi, 'me').mockResolvedValueOnce(acmeAdminUser);
    vi.spyOn(dashboardApi, 'getMetrics').mockResolvedValueOnce(acmeDashboardMetrics);
    vi.spyOn(ticketsApi, 'list').mockResolvedValueOnce(buildTicketPage([buildTicket()]));

    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });

    await user.type(screen.getByLabelText(/tenant slug/i), 'acme');
    await user.type(screen.getByLabelText(/email/i), acmeAdminUser.email);
    await user.type(screen.getByLabelText(/^password$/i), 'ValidPass!2026');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByRole('heading', { name: /acme corporation helpdesk/i }, { timeout: 5000 })
    ).toBeInTheDocument();
    expect(meSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('active-tenant-banner')).toHaveTextContent('Acme Corporation');

    // Verify JWT is held strictly in memory, NEVER in browser storage
    expect(tokenStore.getAccessToken()).toBe(loginResp.accessToken);
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('displays backend authentication error when login fails with 401', async () => {
    const user = userEvent.setup();
    vi.spyOn(authApi, 'login').mockRejectedValueOnce(
      new ApiClientError('Invalid email or password.', 401, 'UNAUTHORIZED')
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });

    await user.type(screen.getByLabelText(/tenant slug/i), 'acme');
    await user.type(screen.getByLabelText(/email/i), acmeAdminUser.email);
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPassword!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
    expect(tokenStore.getAccessToken()).toBeNull();
  });

  it('redirects unauthenticated visitors from protected routes to /login', async () => {
    renderWithProviders(<AppRoutes />, { initialEntries: ['/tickets'] });

    expect(await screen.findByRole('heading', { name: /sign in to your workspace/i })).toBeInTheDocument();
  });

  it('blocks non-admin roles from accessing Tenant Users administration route', async () => {
    renderWithProviders(<AppRoutes />, {
      initialEntries: ['/users'],
      initialUser: acmeRequesterUser,
    });

    expect(await screen.findByText(/restricted workspace section/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /tenant users/i })).not.toBeInTheDocument();
  });

  it('calls POST /auth/logout, clears in-memory token, purges cached React Query tenant data, and redirects to login', async () => {
    const user = userEvent.setup();
    const queryClient = createTestQueryClient();
    const logoutSpy = vi.spyOn(authApi, 'logout').mockResolvedValueOnce();
    vi.spyOn(dashboardApi, 'getMetrics').mockResolvedValueOnce(acmeDashboardMetrics);
    vi.spyOn(ticketsApi, 'list').mockResolvedValueOnce(buildTicketPage([buildTicket()]));

    renderWithProviders(<AppRoutes />, {
      initialEntries: ['/dashboard'],
      initialUser: acmeAdminUser,
      queryClient,
    });

    expect(
      await screen.findByRole('heading', { name: /acme corporation helpdesk/i }, { timeout: 5000 })
    ).toBeInTheDocument();
    // Confirm tenant data is present in React Query cache before logout
    expect(queryClient.getQueryCache().getAll().length).toBeGreaterThan(0);
    expect(tokenStore.getAccessToken()).toBe('test-in-memory-jwt');

    await user.click(screen.getByRole('button', { name: /sign out/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /sign in to your workspace/i })).toBeInTheDocument();
    });

    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(tokenStore.getAccessToken()).toBeNull();
    // Critical security verification: ALL cached tenant queries purged on logout
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  });

  it('handles 401 session expiration from the HTTP interceptor by clearing token, cache, and redirecting to /login', async () => {
    const queryClient = createTestQueryClient();
    const { httpClient } = await import('@/api/httpClient');
    const { AxiosError, AxiosHeaders } = await import('axios');

    vi.spyOn(dashboardApi, 'getMetrics').mockResolvedValueOnce(acmeDashboardMetrics);
    vi.spyOn(ticketsApi, 'list').mockResolvedValueOnce(buildTicketPage([buildTicket()]));

    renderWithProviders(<AppRoutes />, {
      initialEntries: ['/dashboard'],
      initialUser: acmeAdminUser,
      queryClient,
    });

    expect(
      await screen.findByRole('heading', { name: /acme corporation helpdesk/i }, { timeout: 5000 })
    ).toBeInTheDocument();
    expect(queryClient.getQueryCache().getAll().length).toBeGreaterThan(0);

    // Simulate a 401 Unauthorized response passing through Axios response interceptor
    const axios401 = new AxiosError(
      'Unauthorized',
      'ERR_BAD_REQUEST',
      { url: '/tickets', headers: new AxiosHeaders() },
      undefined,
      {
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config: { url: '/tickets', headers: new AxiosHeaders() },
        data: {
          timestamp: new Date().toISOString(),
          status: 401,
          error: 'Unauthorized',
          code: 'UNAUTHORIZED',
          message: 'Authentication token has been revoked.',
          path: '/api/v1/tickets',
        },
      }
    );

    const interceptors = httpClient.interceptors.response as unknown as {
      handlers: Array<{ rejected?: (err: unknown) => Promise<never> }>;
    };
    const rejectedHandler = interceptors.handlers[0]?.rejected;
    expect(rejectedHandler).toBeDefined();

    await act(async () => {
      await expect(rejectedHandler!(axios401)).rejects.toThrow(
        'Authentication token has been revoked.'
      );
    });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /sign in to your workspace/i })).toBeInTheDocument();
    });
    expect(screen.getAllByText('Authentication token has been revoked.').length).toBeGreaterThanOrEqual(1);
    expect(tokenStore.getAccessToken()).toBeNull();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  });
});
