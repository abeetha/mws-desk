import type {
  AuthenticatedUserResponse,
  DashboardMetricsResponse,
  LoginResponse,
  PageResponse,
  TenantUserResponse,
  TicketActivityResponse,
  TicketResponse,
} from '@/types/api';

export const ACME_TENANT_ID = '11111111-1111-1111-1111-111111111111';
export const GLOBEX_TENANT_ID = '22222222-2222-2222-2222-222222222222';

export const acmeAdminUser: AuthenticatedUserResponse = {
  userId: 'aaaa0001-0000-0000-0000-000000000001',
  email: 'admin@acme.mws.local',
  fullName: 'Alice Morgan',
  userStatus: 'ACTIVE',
  tenantId: ACME_TENANT_ID,
  tenantSlug: 'acme',
  tenantName: 'Acme Corporation',
  tenantStatus: 'ACTIVE',
  tenantMembershipId: 'mmmm0001-0000-0000-0000-000000000001',
  membershipStatus: 'ACTIVE',
  role: 'TENANT_ADMIN',
};

export const acmeAgentUser: AuthenticatedUserResponse = {
  userId: 'aaaa0002-0000-0000-0000-000000000002',
  email: 'agent@acme.mws.local',
  fullName: 'Arthur Chen',
  userStatus: 'ACTIVE',
  tenantId: ACME_TENANT_ID,
  tenantSlug: 'acme',
  tenantName: 'Acme Corporation',
  tenantStatus: 'ACTIVE',
  tenantMembershipId: 'mmmm0002-0000-0000-0000-000000000002',
  membershipStatus: 'ACTIVE',
  role: 'AGENT',
};

export const acmeOtherAgentUser: AuthenticatedUserResponse = {
  userId: 'aaaa0004-0000-0000-0000-000000000004',
  email: 'agent2@acme.mws.local',
  fullName: 'Aaron Diaz',
  userStatus: 'ACTIVE',
  tenantId: ACME_TENANT_ID,
  tenantSlug: 'acme',
  tenantName: 'Acme Corporation',
  tenantStatus: 'ACTIVE',
  tenantMembershipId: 'mmmm0004-0000-0000-0000-000000000004',
  membershipStatus: 'ACTIVE',
  role: 'AGENT',
};

export const acmeRequesterUser: AuthenticatedUserResponse = {
  userId: 'aaaa0003-0000-0000-0000-000000000003',
  email: 'requester@acme.mws.local',
  fullName: 'Amy Patel',
  userStatus: 'ACTIVE',
  tenantId: ACME_TENANT_ID,
  tenantSlug: 'acme',
  tenantName: 'Acme Corporation',
  tenantStatus: 'ACTIVE',
  tenantMembershipId: 'mmmm0003-0000-0000-0000-000000000003',
  membershipStatus: 'ACTIVE',
  role: 'REQUESTER',
};

export const globexAdminUser: AuthenticatedUserResponse = {
  userId: 'bbbb0001-0000-0000-0000-000000000001',
  email: 'admin@globex.mws.local',
  fullName: 'Grace Novak',
  userStatus: 'ACTIVE',
  tenantId: GLOBEX_TENANT_ID,
  tenantSlug: 'globex',
  tenantName: 'Globex Solutions',
  tenantStatus: 'ACTIVE',
  tenantMembershipId: 'nnnn0001-0000-0000-0000-000000000001',
  membershipStatus: 'ACTIVE',
  role: 'TENANT_ADMIN',
};

export function createLoginResponse(user: AuthenticatedUserResponse): LoginResponse {
  return {
    accessToken: `mock-jwt-for-${user.tenantSlug}-${user.role.toLowerCase()}`,
    tokenType: 'Bearer',
    expiresInSeconds: 28800,
    expiresAt: new Date(Date.now() + 28_800_000).toISOString(),
    user,
  };
}

export const acmeDashboardMetrics: DashboardMetricsResponse = {
  tenantId: ACME_TENANT_ID,
  tenantSlug: 'acme',
  scope: 'TENANT_ALL',
  totalTickets: 12,
  openTickets: 3,
  assignedTickets: 2,
  inProgressTickets: 4,
  resolvedTickets: 2,
  closedTickets: 1,
  unassignedOpenTickets: 3,
  countsByStatus: {
    OPEN: 3,
    ASSIGNED: 2,
    IN_PROGRESS: 4,
    RESOLVED: 2,
    CLOSED: 1,
  },
  countsByPriority: {
    LOW: 2,
    MEDIUM: 5,
    HIGH: 3,
    URGENT: 2,
  },
};

export const acmeTenantUsers: TenantUserResponse[] = [
  {
    userId: acmeAdminUser.userId,
    tenantMembershipId: acmeAdminUser.tenantMembershipId,
    tenantId: ACME_TENANT_ID,
    email: acmeAdminUser.email,
    fullName: acmeAdminUser.fullName,
    userActive: true,
    role: 'TENANT_ADMIN',
    membershipStatus: 'ACTIVE',
    createdAt: '2026-11-29T10:00:00Z',
  },
  {
    userId: acmeAgentUser.userId,
    tenantMembershipId: acmeAgentUser.tenantMembershipId,
    tenantId: ACME_TENANT_ID,
    email: acmeAgentUser.email,
    fullName: acmeAgentUser.fullName,
    userActive: true,
    role: 'AGENT',
    membershipStatus: 'ACTIVE',
    createdAt: '2026-11-29T10:05:00Z',
  },
  {
    userId: acmeRequesterUser.userId,
    tenantMembershipId: acmeRequesterUser.tenantMembershipId,
    tenantId: ACME_TENANT_ID,
    email: acmeRequesterUser.email,
    fullName: acmeRequesterUser.fullName,
    userActive: true,
    role: 'REQUESTER',
    membershipStatus: 'ACTIVE',
    createdAt: '2026-11-29T10:10:00Z',
  },
];

export function buildTicket(overrides: Partial<TicketResponse> = {}): TicketResponse {
  return {
    id: 'tttt0001-0000-0000-0000-000000000001',
    tenantId: ACME_TENANT_ID,
    ticketNumber: 1,
    title: 'Corporate VPN disconnects after 15 minutes',
    description: 'Users on the finance subnet experience repeated VPN drops.',
    status: 'OPEN',
    priority: 'HIGH',
    createdByUserId: acmeRequesterUser.userId,
    createdBy: {
      id: acmeRequesterUser.userId,
      email: acmeRequesterUser.email,
      fullName: acmeRequesterUser.fullName,
      role: 'REQUESTER',
    },
    currentAssigneeUserId: null,
    currentAssignee: null,
    version: 0,
    createdAt: '2026-11-29T12:00:00Z',
    updatedAt: '2026-11-29T12:00:00Z',
    resolvedAt: null,
    closedAt: null,
    ...overrides,
  };
}

export function buildTicketPage(items: TicketResponse[]): PageResponse<TicketResponse> {
  return {
    content: items,
    page: 0,
    size: 20,
    totalElements: items.length,
    totalPages: items.length > 0 ? 1 : 0,
    first: true,
    last: true,
  };
}

export const sampleActivities: TicketActivityResponse[] = [
  {
    id: 'act-1',
    tenantId: ACME_TENANT_ID,
    ticketId: 'tttt0001-0000-0000-0000-000000000001',
    actorUserId: acmeRequesterUser.userId,
    actor: {
      id: acmeRequesterUser.userId,
      email: acmeRequesterUser.email,
      fullName: acmeRequesterUser.fullName,
      role: 'REQUESTER',
    },
    actionType: 'TICKET_CREATED',
    fromValue: null,
    toValue: 'OPEN',
    details: { ticketNumber: 1, priority: 'HIGH' },
    createdAt: '2026-11-29T12:00:00Z',
  },
  {
    id: 'act-2',
    tenantId: ACME_TENANT_ID,
    ticketId: 'tttt0001-0000-0000-0000-000000000001',
    actorUserId: acmeAdminUser.userId,
    actor: {
      id: acmeAdminUser.userId,
      email: acmeAdminUser.email,
      fullName: acmeAdminUser.fullName,
      role: 'TENANT_ADMIN',
    },
    actionType: 'TICKET_ASSIGNED',
    fromValue: null,
    toValue: acmeAgentUser.userId,
    details: {
      assigneeName: acmeAgentUser.fullName,
      assigneeEmail: acmeAgentUser.email,
      note: 'Primary network engineer',
    },
    createdAt: '2026-11-29T12:05:00Z',
  },
  {
    id: 'act-3',
    tenantId: ACME_TENANT_ID,
    ticketId: 'tttt0001-0000-0000-0000-000000000001',
    actorUserId: acmeAdminUser.userId,
    actor: {
      id: acmeAdminUser.userId,
      email: acmeAdminUser.email,
      fullName: acmeAdminUser.fullName,
      role: 'TENANT_ADMIN',
    },
    actionType: 'PRIORITY_CHANGED',
    fromValue: 'HIGH',
    toValue: 'URGENT',
    details: { reason: 'Escalated to P1 SLA' },
    createdAt: '2026-11-29T12:10:00Z',
  },
  {
    id: 'act-4',
    tenantId: ACME_TENANT_ID,
    ticketId: 'tttt0001-0000-0000-0000-000000000001',
    actorUserId: acmeAgentUser.userId,
    actor: {
      id: acmeAgentUser.userId,
      email: acmeAgentUser.email,
      fullName: acmeAgentUser.fullName,
      role: 'AGENT',
    },
    actionType: 'STATUS_CHANGED',
    fromValue: 'ASSIGNED',
    toValue: 'IN_PROGRESS',
    details: { comment: 'Captured VPN gateway logs' },
    createdAt: '2026-11-29T12:15:00Z',
  },
];
