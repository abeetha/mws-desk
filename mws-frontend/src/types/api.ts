export type RoleCode = 'TENANT_ADMIN' | 'AGENT' | 'REQUESTER';

export type TenantStatus = 'ACTIVE' | 'SUSPENDED';

export type MembershipStatus = 'ACTIVE' | 'SUSPENDED';

export type TicketStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED';

export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type TicketActivityType =
  | 'TICKET_CREATED'
  | 'TICKET_ASSIGNED'
  | 'TICKET_REASSIGNED'
  | 'STATUS_CHANGED'
  | 'PRIORITY_CHANGED';

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  code: string;
  message: string;
  path: string;
  fieldErrors?: Record<string, string>;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

// --- Authentication DTOs ---

export interface LoginRequest {
  email: string;
  password: string;
  tenantSlug?: string;
}

export interface AuthenticatedUserResponse {
  userId: string;
  email: string;
  fullName: string;
  userStatus: string;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  tenantStatus: TenantStatus;
  tenantMembershipId: string;
  membershipStatus: MembershipStatus;
  role: RoleCode;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  expiresAt: string;
  user: AuthenticatedUserResponse;
}

// --- Ticket DTOs ---

export interface UserSummaryResponse {
  id: string;
  email: string;
  fullName: string;
  role: RoleCode;
}

export interface TicketResponse {
  id: string;
  tenantId: string;
  ticketNumber: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  createdByUserId: string;
  createdBy: UserSummaryResponse | null;
  currentAssigneeUserId: string | null;
  currentAssignee: UserSummaryResponse | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  closedAt: string | null;
}

export interface CreateTicketRequest {
  title: string;
  description: string;
  priority?: TicketPriority;
}

export interface AssignTicketRequest {
  assigneeUserId: string;
  note?: string;
}

export interface UpdateTicketPriorityRequest {
  priority: TicketPriority;
  reason?: string;
}

export interface UpdateTicketStatusRequest {
  status: TicketStatus;
  comment?: string;
}

export interface TicketActivityResponse {
  id: string;
  tenantId: string;
  ticketId: string;
  actorUserId: string;
  actor: UserSummaryResponse | null;
  actionType: TicketActivityType;
  fromValue: string | null;
  toValue: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}

export type TicketSortField =
  | 'createdAt'
  | 'updatedAt'
  | 'ticketNumber'
  | 'priority'
  | 'status';

export type SortDirection = 'asc' | 'desc';

export interface TicketListQueryParams {
  status?: TicketStatus;
  priority?: TicketPriority;
  assignedToMe?: boolean;
  page?: number;
  size?: number;
  sortBy?: TicketSortField;
  sortDir?: SortDirection;
}

// --- Dashboard Metrics DTO ---

export interface DashboardMetricsResponse {
  tenantId: string;
  tenantSlug: string;
  scope: string;
  totalTickets: number;
  openTickets: number;
  assignedTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  closedTickets: number;
  unassignedOpenTickets: number;
  countsByStatus: Record<TicketStatus, number>;
  countsByPriority: Record<TicketPriority, number>;
}

// --- Tenant User Management DTOs ---

export interface TenantUserResponse {
  userId: string;
  tenantMembershipId: string;
  tenantId: string;
  email: string;
  fullName: string;
  userActive: boolean;
  role: RoleCode;
  membershipStatus: MembershipStatus;
  createdAt: string;
}

export interface CreateTenantUserRequest {
  email: string;
  fullName: string;
  password: string;
  role: RoleCode;
}

export interface UpdateMembershipStatusRequest {
  status: MembershipStatus;
}
