import type {
  MembershipStatus,
  RoleCode,
  TicketActivityType,
  TicketPriority,
  TicketStatus,
} from '@/types/api';

const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const dateOnlyFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: '2-digit',
});

export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) {
    return '—';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return dateTimeFormatter.format(date);
}

export function formatDate(isoString: string | null | undefined): string {
  if (!isoString) {
    return '—';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return dateOnlyFormatter.format(date);
}

export function formatTicketNumber(ticketNumber: number): string {
  return `MWS-${String(ticketNumber).padStart(4, '0')}`;
}

export function getInitials(fullName: string | null | undefined): string {
  if (!fullName) {
    return '?';
  }
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return (parts[0] ?? '?').slice(0, 2).toUpperCase();
  }
  const first = parts[0]?.[0] ?? '';
  const last = parts[parts.length - 1]?.[0] ?? '';
  return `${first}${last}`.toUpperCase();
}

export const ROLE_LABELS: Record<RoleCode, string> = {
  TENANT_ADMIN: 'Tenant Admin',
  AGENT: 'Support Agent',
  REQUESTER: 'Requester',
};

export const STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: 'Open',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
};

export const MEMBERSHIP_STATUS_LABELS: Record<MembershipStatus, string> = {
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
};

export const ACTIVITY_TYPE_LABELS: Record<TicketActivityType, string> = {
  TICKET_CREATED: 'Ticket Created',
  TICKET_ASSIGNED: 'Agent Assigned',
  TICKET_REASSIGNED: 'Ticket Reassigned',
  STATUS_CHANGED: 'Status Updated',
  PRIORITY_CHANGED: 'Priority Updated',
};

export const DASHBOARD_SCOPE_LABELS: Record<string, string> = {
  TENANT_ALL: 'Organization-wide scope',
  AGENT_AUTHORIZED: 'Assigned & authored tickets scope',
  REQUESTER_OWN: 'Your submitted tickets scope',
};
