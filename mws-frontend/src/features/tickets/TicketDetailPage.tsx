import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { PageHeader } from '@/components/PageHeader';
import { PriorityChip } from '@/components/PriorityChip';
import { RoleBadge } from '@/components/RoleBadge';
import { StatusChip } from '@/components/StatusChip';
import { ActivityTimeline } from '@/features/activity/ActivityTimeline';
import { useTicketActivities } from '@/features/activity/useTicketActivities';
import { TicketAssignmentCard } from '@/features/tickets/TicketAssignmentCard';
import { TicketPriorityCard } from '@/features/tickets/TicketPriorityCard';
import { TicketWorkflowCard } from '@/features/tickets/TicketWorkflowCard';
import { useTicketDetail } from '@/features/tickets/useTickets';
import { formatDateTime, formatTicketNumber } from '@/utils/formatters';

interface MetadataRowProps {
  label: string;
  value: string;
  subValue?: string;
  monospace?: boolean;
}

function MetadataRow({ label, value, subValue, monospace = false }: MetadataRowProps) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
        {label}
      </Typography>
      <Typography
        variant="body2"
        color="text.primary"
        fontWeight={500}
        sx={
          monospace
            ? { fontFamily: '"JetBrains Mono", monospace', fontSize: '0.78rem', wordBreak: 'break-all' }
            : undefined
        }
      >
        {value}
      </Typography>
      {subValue ? (
        <Typography variant="caption" color="text.secondary" display="block">
          {subValue}
        </Typography>
      ) : null}
    </Box>
  );
}

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const ticketQuery = useTicketDetail(id);
  const activitiesQuery = useTicketActivities(id);

  if (ticketQuery.isLoading) {
    return <LoadingState label="Loading ticket details..." />;
  }

  if (ticketQuery.isError) {
    return (
      <ErrorState
        error={ticketQuery.error}
        onBack={() => navigate('/tickets')}
        backLabel="Back to Tickets"
        onRetry={() => {
          void ticketQuery.refetch();
        }}
      />
    );
  }

  const ticket = ticketQuery.data;
  if (!ticket) {
    return null;
  }

  return (
    <Box>
      <PageHeader
        title={ticket.title}
        subtitle={`Created ${formatDateTime(ticket.createdAt)} • Last updated ${formatDateTime(ticket.updatedAt)}`}
        eyebrow={
          <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap">
            <Button
              component={RouterLink}
              to="/tickets"
              size="small"
              startIcon={<ArrowBackIcon fontSize="small" />}
              sx={{ px: 0 }}
            >
              Tickets
            </Button>
            <Chip
              size="small"
              label={formatTicketNumber(ticket.ticketNumber)}
              sx={{
                fontFamily: '"JetBrains Mono", monospace',
                fontWeight: 700,
                bgcolor: '#E8EEF5',
                color: '#0F2A4A',
              }}
            />
            <StatusChip status={ticket.status} />
            <PriorityChip priority={ticket.priority} />
          </Stack>
        }
      />

      <Grid container spacing={3}>
        {/* Primary Content Column */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={3}>
            {/* Description */}
            <Card>
              <CardContent sx={{ p: 2.75 }}>
                <Typography variant="h6" sx={{ mb: 1.5 }}>
                  Description
                </Typography>
                <Divider sx={{ mb: 2 }} />
                <Typography
                  variant="body1"
                  color="text.primary"
                  sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}
                >
                  {ticket.description}
                </Typography>
              </CardContent>
            </Card>

            {/* Visual Workflow Stepper & Controls */}
            <TicketWorkflowCard ticket={ticket} />

            {/* Chronological Activity Timeline */}
            <ActivityTimeline
              activities={activitiesQuery.data}
              isLoading={activitiesQuery.isLoading}
              isError={activitiesQuery.isError}
              error={activitiesQuery.error}
              onRetry={() => {
                void activitiesQuery.refetch();
              }}
            />
          </Stack>
        </Grid>

        {/* Right Controls & Metadata Column */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2.5}>
            {/* Metadata Card */}
            <Card>
              <CardContent sx={{ p: 2.5 }}>
                <Typography variant="h6" sx={{ mb: 1.5 }}>
                  Ticket Details
                </Typography>
                <Divider sx={{ mb: 2 }} />

                <Stack spacing={2}>
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                      Requester
                    </Typography>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.25 }} flexWrap="wrap">
                      <Typography variant="body2" fontWeight={600}>
                        {ticket.createdBy?.fullName ?? ticket.createdByUserId}
                      </Typography>
                      {ticket.createdBy?.role ? <RoleBadge role={ticket.createdBy.role} /> : null}
                    </Stack>
                    {ticket.createdBy?.email ? (
                      <Typography variant="caption" color="text.secondary">
                        {ticket.createdBy.email}
                      </Typography>
                    ) : null}
                  </Box>

                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                      Current Assignee
                    </Typography>
                    {ticket.currentAssignee ? (
                      <>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.25 }} flexWrap="wrap">
                          <Typography variant="body2" fontWeight={600}>
                            {ticket.currentAssignee.fullName}
                          </Typography>
                          <RoleBadge role={ticket.currentAssignee.role} />
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          {ticket.currentAssignee.email}
                        </Typography>
                      </>
                    ) : (
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                        Unassigned
                      </Typography>
                    )}
                  </Box>

                  <Divider />

                  <MetadataRow label="Created" value={formatDateTime(ticket.createdAt)} />
                  <MetadataRow label="Last Updated" value={formatDateTime(ticket.updatedAt)} />
                  {ticket.resolvedAt ? (
                    <MetadataRow label="Resolved" value={formatDateTime(ticket.resolvedAt)} />
                  ) : null}
                  {ticket.closedAt ? (
                    <MetadataRow label="Closed" value={formatDateTime(ticket.closedAt)} />
                  ) : null}
                  <MetadataRow label="Ticket ID" value={ticket.id} monospace />
                </Stack>
              </CardContent>
            </Card>

            {/* TENANT_ADMIN Assignment Controls */}
            <TicketAssignmentCard ticket={ticket} />

            {/* Authorized Priority Controls */}
            <TicketPriorityCard ticket={ticket} />
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}
