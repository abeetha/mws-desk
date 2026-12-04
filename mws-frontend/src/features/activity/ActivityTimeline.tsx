import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined';
import SyncAltOutlinedIcon from '@mui/icons-material/SyncAltOutlined';
import { Box, Card, CardContent, Chip, Divider, Stack, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { PriorityChip } from '@/components/PriorityChip';
import { RoleBadge } from '@/components/RoleBadge';
import { StatusChip } from '@/components/StatusChip';
import type {
  TicketActivityResponse,
  TicketActivityType,
  TicketPriority,
  TicketStatus,
} from '@/types/api';
import { ACTIVITY_TYPE_LABELS, formatDateTime } from '@/utils/formatters';

interface ActivityTimelineProps {
  activities: TicketActivityResponse[] | undefined;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onRetry?: () => void;
}

const VALID_STATUSES = new Set<TicketStatus>([
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
]);

const VALID_PRIORITIES = new Set<TicketPriority>(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

const ACTIVITY_STYLES: Record<
  TicketActivityType,
  { bg: string; color: string; icon: ReactElement }
> = {
  TICKET_CREATED: {
    bg: '#E0F2FE',
    color: '#0369A1',
    icon: <AddCircleOutlineIcon sx={{ fontSize: 18 }} />,
  },
  TICKET_ASSIGNED: {
    bg: '#E0E7FF',
    color: '#3730A3',
    icon: <PersonAddAltOutlinedIcon sx={{ fontSize: 18 }} />,
  },
  TICKET_REASSIGNED: {
    bg: '#EDE9FE',
    color: '#6D28D9',
    icon: <SwapHorizOutlinedIcon sx={{ fontSize: 18 }} />,
  },
  STATUS_CHANGED: {
    bg: '#DCFCE7',
    color: '#15803D',
    icon: <SyncAltOutlinedIcon sx={{ fontSize: 18 }} />,
  },
  PRIORITY_CHANGED: {
    bg: '#FEF3C7',
    color: '#B45309',
    icon: <FlagOutlinedIcon sx={{ fontSize: 18 }} />,
  },
};

function readDetailString(details: Record<string, unknown> | null, key: string): string | null {
  if (!details) return null;
  const val = details[key];
  return typeof val === 'string' && val.trim().length > 0 ? val : null;
}

function renderValueTransition(activity: TicketActivityResponse) {
  const { actionType, fromValue, toValue, details } = activity;

  if (actionType === 'STATUS_CHANGED') {
    const fromStatus = fromValue && VALID_STATUSES.has(fromValue as TicketStatus)
      ? (fromValue as TicketStatus)
      : null;
    const toStatus = toValue && VALID_STATUSES.has(toValue as TicketStatus)
      ? (toValue as TicketStatus)
      : null;

    if (fromStatus || toStatus) {
      return (
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mt: 1 }}>
          {fromStatus ? <StatusChip status={fromStatus} /> : null}
          {fromStatus && toStatus ? (
            <ArrowForwardIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
          ) : null}
          {toStatus ? <StatusChip status={toStatus} /> : null}
        </Stack>
      );
    }
  }

  if (actionType === 'PRIORITY_CHANGED') {
    const fromPriority = fromValue && VALID_PRIORITIES.has(fromValue as TicketPriority)
      ? (fromValue as TicketPriority)
      : null;
    const toPriority = toValue && VALID_PRIORITIES.has(toValue as TicketPriority)
      ? (toValue as TicketPriority)
      : null;

    if (fromPriority || toPriority) {
      return (
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mt: 1 }}>
          {fromPriority ? <PriorityChip priority={fromPriority} /> : null}
          {fromPriority && toPriority ? (
            <ArrowForwardIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
          ) : null}
          {toPriority ? <PriorityChip priority={toPriority} /> : null}
        </Stack>
      );
    }
  }

  if (actionType === 'TICKET_ASSIGNED' || actionType === 'TICKET_REASSIGNED') {
    const assigneeName = readDetailString(details, 'assigneeName');
    const assigneeEmail = readDetailString(details, 'assigneeEmail');
    const targetLabel = assigneeName
      ? assigneeEmail
        ? `${assigneeName} (${assigneeEmail})`
        : assigneeName
      : toValue;

    return (
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mt: 1 }}>
        {fromValue ? (
          <>
            <Chip
              size="small"
              variant="outlined"
              label={`From: ${fromValue.slice(0, 8)}...`}
              sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.72rem' }}
            />
            <ArrowForwardIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
          </>
        ) : null}
        {targetLabel ? (
          <Chip
            size="small"
            label={`Assigned to: ${targetLabel}`}
            sx={{ bgcolor: '#EEF2FF', color: '#3730A3', border: '1px solid #C7D2FE' }}
          />
        ) : null}
      </Stack>
    );
  }

  if (actionType === 'TICKET_CREATED' && toValue && VALID_STATUSES.has(toValue as TicketStatus)) {
    const initialPriority = readDetailString(details, 'priority');
    return (
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mt: 1 }}>
        <StatusChip status={toValue as TicketStatus} />
        {initialPriority && VALID_PRIORITIES.has(initialPriority as TicketPriority) ? (
          <PriorityChip priority={initialPriority as TicketPriority} />
        ) : null}
      </Stack>
    );
  }

  if (fromValue || toValue) {
    return (
      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.75, display: 'block' }}>
        {fromValue ? `${fromValue} -> ` : ''}
        {toValue ?? ''}
      </Typography>
    );
  }

  return null;
}

export function ActivityTimeline({
  activities,
  isLoading,
  isError,
  error,
  onRetry,
}: ActivityTimelineProps) {
  return (
    <Card>
      <CardContent sx={{ p: 2.75 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Box>
            <Typography variant="h6">Activity History</Typography>
            <Typography variant="caption" color="text.secondary">
              Immutable server-recorded audit trail for this ticket
            </Typography>
          </Box>
          {activities ? (
            <Chip size="small" label={`${activities.length} events`} variant="outlined" />
          ) : null}
        </Stack>
        <Divider sx={{ mb: 2.5 }} />

        {isLoading ? (
          <LoadingState label="Loading activity timeline..." minHeight={140} />
        ) : isError ? (
          <ErrorState error={error} compact onRetry={onRetry} />
        ) : !activities || activities.length === 0 ? (
          <EmptyState
            title="No activity recorded"
            description="Audit events appear here when the ticket is created, assigned, prioritized, or transitioned."
          />
        ) : (
          <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }} aria-label="Ticket activity timeline">
            {activities.map((activity, index) => {
              const style = ACTIVITY_STYLES[activity.actionType];
              const isLast = index === activities.length - 1;
              const noteText =
                readDetailString(activity.details, 'comment') ??
                readDetailString(activity.details, 'note') ??
                readDetailString(activity.details, 'reason');

              return (
                <Box
                  key={activity.id}
                  component="li"
                  sx={{
                    display: 'flex',
                    gap: 2,
                    position: 'relative',
                    pb: isLast ? 0 : 3,
                  }}
                >
                  {/* Vertical rail + icon */}
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <Box
                      sx={{
                        width: 34,
                        height: 34,
                        borderRadius: '50%',
                        bgcolor: style.bg,
                        color: style.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        zIndex: 1,
                      }}
                    >
                      {style.icon}
                    </Box>
                    {!isLast ? (
                      <Box
                        sx={{
                          width: 2,
                          flexGrow: 1,
                          bgcolor: 'divider',
                          mt: 0.75,
                        }}
                      />
                    ) : null}
                  </Box>

                  {/* Event content */}
                  <Box sx={{ flexGrow: 1, minWidth: 0, pt: 0.25 }}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent="space-between"
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                      spacing={0.5}
                    >
                      <Typography variant="subtitle2" color="text.primary">
                        {ACTIVITY_TYPE_LABELS[activity.actionType]}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDateTime(activity.createdAt)}
                      </Typography>
                    </Stack>

                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mt: 0.5 }}>
                      <Typography variant="body2" color="text.secondary">
                        By{' '}
                        <Box component="span" fontWeight={600} color="text.primary">
                          {activity.actor?.fullName ?? activity.actorUserId}
                        </Box>
                      </Typography>
                      {activity.actor?.role ? <RoleBadge role={activity.actor.role} /> : null}
                    </Stack>

                    {renderValueTransition(activity)}

                    {noteText ? (
                      <Box
                        sx={{
                          mt: 1.25,
                          p: 1.25,
                          borderRadius: 1.5,
                          bgcolor: '#F8FAFC',
                          border: '1px solid',
                          borderColor: 'divider',
                        }}
                      >
                        <Typography variant="body2" color="text.secondary">
                          {noteText}
                        </Typography>
                      </Box>
                    ) : null}
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
