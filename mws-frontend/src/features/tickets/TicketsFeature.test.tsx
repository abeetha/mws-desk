import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@/api/errors';
import { ticketsApi } from '@/api/ticketsApi';
import { usersApi } from '@/api/usersApi';
import { AppRoutes } from '@/app/AppRouter';
import { TicketsListPage } from '@/features/tickets/TicketsListPage';
import {
  acmeAdminUser,
  acmeAgentUser,
  acmeOtherAgentUser,
  acmeRequesterUser,
  acmeTenantUsers,
  buildTicket,
  buildTicketPage,
  sampleActivities,
} from '@/test/fixtures';
import { renderWithProviders } from '@/test/testUtils';

describe('Ticket Listing, Creation, Assignment Permissions, and Workflow Transitions', () => {
  it('renders tickets list with formatted ticket numbers, status, priority, and supports quick search', async () => {
    const user = userEvent.setup();
    const ticket1 = buildTicket({ ticketNumber: 1, title: 'VPN disconnects frequently', priority: 'URGENT', status: 'OPEN' });
    const ticket2 = buildTicket({
      id: 'tttt0002-0000-0000-0000-000000000002',
      ticketNumber: 2,
      title: 'Billing export stalled',
      priority: 'MEDIUM',
      status: 'IN_PROGRESS',
      currentAssigneeUserId: acmeAgentUser.userId,
      currentAssignee: {
        id: acmeAgentUser.userId,
        email: acmeAgentUser.email,
        fullName: acmeAgentUser.fullName,
        role: 'AGENT',
      },
    });

    vi.spyOn(ticketsApi, 'list').mockResolvedValueOnce(buildTicketPage([ticket1, ticket2]));

    renderWithProviders(<TicketsListPage />, { initialUser: acmeAdminUser });

    expect(await screen.findByText('MWS-0001')).toBeInTheDocument();
    expect(screen.getByText('VPN disconnects frequently')).toBeInTheDocument();
    expect(screen.getByText('MWS-0002')).toBeInTheDocument();
    expect(screen.getByText('Billing export stalled')).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/search ticket/i), 'Billing');
    expect(screen.getByText('Billing export stalled')).toBeInTheDocument();
    expect(screen.queryByText('VPN disconnects frequently')).not.toBeInTheDocument();
  });

  it('validates Create Ticket fields against CreateTicketRequest DTO and navigates to details on success', async () => {
    const user = userEvent.setup();
    const createdTicket = buildTicket({
      id: 'tttt9999-0000-0000-0000-000000000099',
      ticketNumber: 4,
      title: 'SSO login loop on staging',
      description: 'Redirect loop occurs immediately after SAML callback.',
      priority: 'HIGH',
    });

    const createSpy = vi.spyOn(ticketsApi, 'create').mockResolvedValueOnce(createdTicket);
    vi.spyOn(ticketsApi, 'getById').mockResolvedValueOnce(createdTicket);
    vi.spyOn(ticketsApi, 'listActivities').mockResolvedValueOnce([sampleActivities[0]!]);

    renderWithProviders(<AppRoutes />, {
      initialEntries: ['/tickets/new'],
      initialUser: acmeRequesterUser,
    });

    // Submit empty form -> validation errors shown
    await user.click(screen.getByRole('button', { name: /submit ticket/i }));
    expect(await screen.findByText('Subject must be at least 3 characters.')).toBeInTheDocument();
    expect(screen.getByText('Description must be at least 5 characters.')).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();

    // Fill valid payload matching CreateTicketRequest
    const subjectInput = screen.getByLabelText(/subject/i);
    await user.click(subjectInput);
    await user.paste('SSO login loop on staging');

    const descriptionInput = screen.getByLabelText(/description/i);
    await user.click(descriptionInput);
    await user.paste('Redirect loop occurs immediately after SAML callback.');

    await user.click(screen.getByRole('button', { name: /submit ticket/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({
        title: 'SSO login loop on staging',
        description: 'Redirect loop occurs immediately after SAML callback.',
        priority: 'MEDIUM',
      });
    });

    // Navigates to created ticket detail page
    expect(await screen.findByRole('heading', { name: 'SSO login loop on staging' })).toBeInTheDocument();
  });

  it('shows agent assignment controls ONLY to TENANT_ADMIN and hides them from AGENT and REQUESTER', async () => {
    const openTicket = buildTicket({ status: 'OPEN' });

    // 1. REQUESTER -> no Agent Assignment card
    vi.spyOn(ticketsApi, 'getById').mockResolvedValueOnce(openTicket);
    vi.spyOn(ticketsApi, 'listActivities').mockResolvedValueOnce([sampleActivities[0]!]);
    const usersSpy = vi.spyOn(usersApi, 'list').mockResolvedValue(acmeTenantUsers);

    const { unmount } = renderWithProviders(<AppRoutes />, {
      initialEntries: [`/tickets/${openTicket.id}`],
      initialUser: acmeRequesterUser,
    });

    expect(await screen.findByRole('heading', { name: openTicket.title })).toBeInTheDocument();
    expect(screen.queryByText('Agent Assignment')).not.toBeInTheDocument();
    expect(usersSpy).not.toHaveBeenCalled();
    unmount();

    // 2. AGENT -> no Agent Assignment card
    vi.spyOn(ticketsApi, 'getById').mockResolvedValueOnce(openTicket);
    vi.spyOn(ticketsApi, 'listActivities').mockResolvedValueOnce([sampleActivities[0]!]);
    const { unmount: unmountAgent } = renderWithProviders(<AppRoutes />, {
      initialEntries: [`/tickets/${openTicket.id}`],
      initialUser: acmeAgentUser,
    });

    expect(await screen.findByRole('heading', { name: openTicket.title })).toBeInTheDocument();
    expect(screen.queryByText('Agent Assignment')).not.toBeInTheDocument();
    unmountAgent();

    // 3. TENANT_ADMIN -> sees Agent Assignment card backed by /api/v1/users
    vi.spyOn(ticketsApi, 'getById').mockResolvedValueOnce(openTicket);
    vi.spyOn(ticketsApi, 'listActivities').mockResolvedValueOnce([sampleActivities[0]!]);

    renderWithProviders(<AppRoutes />, {
      initialEntries: [`/tickets/${openTicket.id}`],
      initialUser: acmeAdminUser,
    });

    expect(await screen.findByText('Agent Assignment')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /assign agent/i })).toBeInTheDocument();
    expect(usersSpy).toHaveBeenCalled();
  });

  it('displays only valid linear workflow transitions, enforces confirmation dialog, and never permits reopening CLOSED tickets', async () => {
    const user = userEvent.setup();
    const assignedTicket = buildTicket({
      status: 'ASSIGNED',
      currentAssigneeUserId: acmeAgentUser.userId,
      currentAssignee: {
        id: acmeAgentUser.userId,
        email: acmeAgentUser.email,
        fullName: acmeAgentUser.fullName,
        role: 'AGENT',
      },
    });
    const inProgressTicket = buildTicket({
      ...assignedTicket,
      status: 'IN_PROGRESS',
    });

    vi.spyOn(ticketsApi, 'getById')
      .mockResolvedValueOnce(assignedTicket)
      .mockResolvedValue(inProgressTicket);
    vi.spyOn(ticketsApi, 'listActivities').mockResolvedValue(sampleActivities);
    const updateStatusSpy = vi.spyOn(ticketsApi, 'updateStatus').mockResolvedValueOnce(inProgressTicket);

    const { unmount } = renderWithProviders(<AppRoutes />, {
      initialEntries: [`/tickets/${assignedTicket.id}`],
      initialUser: acmeAgentUser,
    });

    // Assigned agent sees ONLY the valid next stage: ASSIGNED -> IN_PROGRESS
    const startWorkBtn = await screen.findByRole('button', { name: /start work \(in progress\)/i });
    expect(screen.queryByRole('button', { name: /mark as resolved/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /close ticket/i })).not.toBeInTheDocument();

    await user.click(startWorkBtn);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/move ticket to in progress\?/i)).toBeInTheDocument();
    const commentInput = within(dialog).getByLabelText(/transition comment/i);
    await user.click(commentInput);
    await user.paste('Starting root-cause analysis');
    await user.click(within(dialog).getByRole('button', { name: /start work \(in progress\)/i }));

    await waitFor(() => {
      expect(updateStatusSpy).toHaveBeenCalledWith(assignedTicket.id, {
        status: 'IN_PROGRESS',
        comment: 'Starting root-cause analysis',
      });
    });
    unmount();

    // Unassigned agent sees ZERO transition buttons
    vi.spyOn(ticketsApi, 'getById').mockResolvedValueOnce(assignedTicket);
    const { unmount: unmountOtherAgent } = renderWithProviders(<AppRoutes />, {
      initialEntries: [`/tickets/${assignedTicket.id}`],
      initialUser: acmeOtherAgentUser,
    });
    expect(await screen.findByText(/workflow progression/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /start work/i })).not.toBeInTheDocument();
    unmountOtherAgent();

    // CLOSED ticket has NO reopen button even for TENANT_ADMIN
    const closedTicket = buildTicket({
      ...assignedTicket,
      status: 'CLOSED',
      resolvedAt: '2026-11-29T13:00:00Z',
      closedAt: '2026-11-29T14:00:00Z',
    });
    vi.spyOn(ticketsApi, 'getById').mockResolvedValueOnce(closedTicket);
    renderWithProviders(<AppRoutes />, {
      initialEntries: [`/tickets/${closedTicket.id}`],
      initialUser: acmeAdminUser,
    });

    expect(await screen.findByText(/reopening closed tickets is disabled/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /reopen/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /update priority/i })).not.toBeInTheDocument();
  });

  it('renders non-disclosing 404 error state cleanly when accessing an inaccessible ticket ID', async () => {
    vi.spyOn(ticketsApi, 'getById').mockRejectedValueOnce(
      new ApiClientError('Ticket not found.', 404, 'RESOURCE_NOT_FOUND')
    );
    vi.spyOn(ticketsApi, 'listActivities').mockRejectedValueOnce(
      new ApiClientError('Ticket not found.', 404, 'RESOURCE_NOT_FOUND')
    );

    renderWithProviders(<AppRoutes />, {
      initialEntries: ['/tickets/99999999-9999-9999-9999-999999999999'],
      initialUser: acmeAdminUser,
    });
    expect(await screen.findByText('Resource Not Found')).toBeInTheDocument();
    expect(screen.getByText('Ticket not found.')).toBeInTheDocument();
  });
});
