import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { dashboardApi } from '@/api/dashboardApi';
import { ApiClientError } from '@/api/errors';
import { ticketsApi } from '@/api/ticketsApi';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import {
  acmeAdminUser,
  acmeDashboardMetrics,
  buildTicket,
  buildTicketPage,
} from '@/test/fixtures';
import { renderWithProviders } from '@/test/testUtils';

describe('DashboardPage', () => {
  it('renders all 7 KPI cards, scope badge, and status/priority distributions from API metrics', async () => {
    vi.spyOn(dashboardApi, 'getMetrics').mockResolvedValueOnce(acmeDashboardMetrics);
    vi.spyOn(ticketsApi, 'list').mockResolvedValueOnce(buildTicketPage([buildTicket()]));

    renderWithProviders(<DashboardPage />, { initialUser: acmeAdminUser });

    expect(await screen.findByRole('heading', { name: /acme corporation helpdesk/i })).toBeInTheDocument();
    expect(screen.getByTestId('kpi-total-tickets')).toHaveTextContent('12');
    expect(screen.getByTestId('kpi-open-tickets')).toHaveTextContent('3');
    expect(screen.getByTestId('kpi-assigned-tickets')).toHaveTextContent('2');
    expect(screen.getByTestId('kpi-in-progress')).toHaveTextContent('4');
    expect(screen.getByTestId('kpi-resolved-tickets')).toHaveTextContent('2');
    expect(screen.getByTestId('kpi-urgent-tickets')).toHaveTextContent('2');
    expect(screen.getByTestId('kpi-unassigned-tickets')).toHaveTextContent('3');

    expect(screen.getByText(/workflow status breakdown/i)).toBeInTheDocument();
    expect(screen.getByText(/priority distribution/i)).toBeInTheDocument();
    expect(screen.getByText('Organization-wide scope • tenant: acme')).toBeInTheDocument();
    expect(screen.getByText('Corporate VPN disconnects after 15 minutes')).toBeInTheDocument();
  });

  it('renders an actionable error state when metrics API returns an error', async () => {
    vi.spyOn(dashboardApi, 'getMetrics').mockRejectedValueOnce(
      new ApiClientError('Service temporarily unavailable', 503, 'HTTP_ERROR')
    );
    vi.spyOn(ticketsApi, 'list').mockResolvedValueOnce(buildTicketPage([]));

    renderWithProviders(<DashboardPage />, { initialUser: acmeAdminUser });

    expect(await screen.findByText(/unable to load dashboard metrics/i)).toBeInTheDocument();
    expect(screen.getByText('Service temporarily unavailable')).toBeInTheDocument();
  });
});
