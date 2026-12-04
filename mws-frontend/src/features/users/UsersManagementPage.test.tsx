import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { usersApi } from '@/api/usersApi';
import { UsersManagementPage } from '@/features/users/UsersManagementPage';
import { acmeAdminUser, acmeTenantUsers } from '@/test/fixtures';
import { renderWithProviders } from '@/test/testUtils';

describe('UsersManagementPage', () => {
  it('lists tenant members, disables self-suspension, and supports creating a new tenant member', async () => {
    const user = userEvent.setup();
    vi.spyOn(usersApi, 'list').mockResolvedValue(acmeTenantUsers);
    const createSpy = vi.spyOn(usersApi, 'create').mockResolvedValueOnce({
      userId: 'aaaa0099-0000-0000-0000-000000000099',
      tenantMembershipId: 'mmmm0099-0000-0000-0000-000000000099',
      tenantId: acmeAdminUser.tenantId,
      email: 'newagent@acme.mws.local',
      fullName: 'Noah Brooks',
      userActive: true,
      role: 'AGENT',
      membershipStatus: 'ACTIVE',
      createdAt: '2026-11-30T00:00:00Z',
    });

    renderWithProviders(<UsersManagementPage />, { initialUser: acmeAdminUser });

    expect(await screen.findByText('Alice Morgan')).toBeInTheDocument();
    expect(screen.getByText('Arthur Chen')).toBeInTheDocument();
    expect(screen.getByText('Amy Patel')).toBeInTheDocument();

    // Admin cannot suspend own membership
    const suspendButtons = screen.getAllByRole('button', { name: /suspend/i });
    expect(suspendButtons[0]).toBeDisabled();
    expect(suspendButtons[1]).toBeEnabled();

    // Open Add Member dialog and submit
    await user.click(screen.getByRole('button', { name: /add member/i }));
    await user.type(screen.getByLabelText(/full name/i), 'Noah Brooks');
    await user.type(screen.getByLabelText(/email address/i), 'newagent@acme.mws.local');
    await user.type(screen.getByLabelText(/initial password/i), 'StrongPass!2026');
    await user.click(screen.getByRole('button', { name: /create member/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({
        fullName: 'Noah Brooks',
        email: 'newagent@acme.mws.local',
        password: 'StrongPass!2026',
        role: 'AGENT',
      });
    });
  });
});
