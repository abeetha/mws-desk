import type {
  AuthenticatedUserResponse,
  TicketPriority,
  TicketResponse,
  TicketStatus,
} from '@/types/api';

export const WORKFLOW_STAGES: readonly TicketStatus[] = [
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
];

export const PRIORITY_OPTIONS: readonly TicketPriority[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'URGENT',
];

/**
 * Returns the next valid linear status for PATCH /api/v1/tickets/{id}/status.
 * OPEN -> ASSIGNED happens exclusively through POST /api/v1/tickets/{id}/assign.
 * CLOSED is terminal; reopening is intentionally disallowed.
 */
export function getNextPatchableStatus(currentStatus: TicketStatus): TicketStatus | null {
  switch (currentStatus) {
    case 'ASSIGNED':
      return 'IN_PROGRESS';
    case 'IN_PROGRESS':
      return 'RESOLVED';
    case 'RESOLVED':
      return 'CLOSED';
    case 'OPEN':
    case 'CLOSED':
      return null;
  }
}

export function getStatusActionLabel(nextStatus: TicketStatus): string {
  switch (nextStatus) {
    case 'IN_PROGRESS':
      return 'Start Work (In Progress)';
    case 'RESOLVED':
      return 'Mark as Resolved';
    case 'CLOSED':
      return 'Close Ticket';
    case 'ASSIGNED':
      return 'Mark Assigned';
    case 'OPEN':
      return 'Open';
  }
}

export function isTicketAssignable(status: TicketStatus): boolean {
  return status !== 'RESOLVED' && status !== 'CLOSED';
}

export function isPriorityMutable(status: TicketStatus): boolean {
  return status !== 'CLOSED';
}

export function canUserAssignTicket(
  user: AuthenticatedUserResponse | null,
  ticket: TicketResponse
): boolean {
  if (!user) return false;
  return user.role === 'TENANT_ADMIN' && isTicketAssignable(ticket.status);
}

export function canUserAdvanceStatus(
  user: AuthenticatedUserResponse | null,
  ticket: TicketResponse
): boolean {
  if (!user) return false;
  if (getNextPatchableStatus(ticket.status) === null) return false;
  if (user.role === 'TENANT_ADMIN') return true;
  if (user.role === 'AGENT') {
    return ticket.currentAssigneeUserId === user.userId;
  }
  return false;
}

export function canUserEditPriority(
  user: AuthenticatedUserResponse | null,
  ticket: TicketResponse
): boolean {
  if (!user || !isPriorityMutable(ticket.status)) return false;
  if (user.role === 'TENANT_ADMIN') return true;
  if (user.role === 'AGENT') {
    return ticket.currentAssigneeUserId === user.userId;
  }
  return false;
}
