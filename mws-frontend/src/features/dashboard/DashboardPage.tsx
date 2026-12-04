import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import PendingActionsOutlinedIcon from '@mui/icons-material/PendingActionsOutlined';
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import type { ReactElement } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { PageHeader } from '@/components/PageHeader';
import { PriorityChip } from '@/components/PriorityChip';
import { StatusChip } from '@/components/StatusChip';
import { useDashboardMetrics } from '@/features/dashboard/useDashboardMetrics';
import { useTicketsList } from '@/features/tickets/useTickets';
import { useAuth } from '@/hooks/useAuth';
import type { TicketPriority, TicketStatus } from '@/types/api';
import {
  DASHBOARD_SCOPE_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  formatDate,
  formatTicketNumber,
} from '@/utils/formatters';

interface KpiCardItem {
  label: string;
  value: number;
  accent: string;
  iconBg: string;
  icon: ReactElement;
}

const STATUS_ORDER: readonly TicketStatus[] = [
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
];

const STATUS_BAR_COLORS: Record<TicketStatus, string> = {
  OPEN: '#0284C7',
  ASSIGNED: '#4F46E5',
  IN_PROGRESS: '#D97706',
  RESOLVED: '#16A34A',
  CLOSED: '#64748B',
};

const PRIORITY_ORDER: readonly TicketPriority[] = ['URGENT', 'HIGH', 'MEDIUM', 'LOW'];

const PRIORITY_BAR_COLORS: Record<TicketPriority, string> = {
  URGENT: '#DC2626',
  HIGH: '#EA580C',
  MEDIUM: '#2563EB',
  LOW: '#64748B',
};

export function DashboardPage() {
  const { user } = useAuth();
  const metricsQuery = useDashboardMetrics();
  const recentTicketsQuery = useTicketsList({
    page: 0,
    size: 5,
    sortBy: 'createdAt',
    sortDir: 'desc',
  });

  if (metricsQuery.isLoading) {
    return <LoadingState label="Loading workspace metrics..." />;
  }

  if (metricsQuery.isError) {
    return (
      <ErrorState
        error={metricsQuery.error}
        title="Unable to load dashboard metrics"
        onRetry={() => {
          void metricsQuery.refetch();
        }}
      />
    );
  }

  const metrics = metricsQuery.data;
  if (!metrics) {
    return null;
  }

  const urgentCount = metrics.countsByPriority.URGENT ?? 0;
  const totalForPercent = Math.max(metrics.totalTickets, 1);

  const kpiItems: readonly KpiCardItem[] = [
    {
      label: 'Total Tickets',
      value: metrics.totalTickets,
      accent: '#0F2A4A',
      iconBg: '#E2E8F0',
      icon: <ConfirmationNumberOutlinedIcon fontSize="small" />,
    },
    {
      label: 'Open Tickets',
      value: metrics.openTickets,
      accent: '#0369A1',
      iconBg: '#E0F2FE',
      icon: <FolderOpenOutlinedIcon fontSize="small" />,
    },
    {
      label: 'Assigned Tickets',
      value: metrics.assignedTickets,
      accent: '#3730A3',
      iconBg: '#E0E7FF',
      icon: <AssignmentIndOutlinedIcon fontSize="small" />,
    },
    {
      label: 'In Progress',
      value: metrics.inProgressTickets,
      accent: '#B45309',
      iconBg: '#FEF3C7',
      icon: <PendingActionsOutlinedIcon fontSize="small" />,
    },
    {
      label: 'Resolved Tickets',
      value: metrics.resolvedTickets,
      accent: '#15803D',
      iconBg: '#DCFCE7',
      icon: <CheckCircleOutlineIcon fontSize="small" />,
    },
    {
      label: 'Urgent Tickets',
      value: urgentCount,
      accent: '#B91C1C',
      iconBg: '#FEE2E2',
      icon: <WarningAmberOutlinedIcon fontSize="small" />,
    },
    {
      label: 'Unassigned Tickets',
      value: metrics.unassignedOpenTickets,
      accent: '#475569',
      iconBg: '#F1F5F9',
      icon: <PersonOffOutlinedIcon fontSize="small" />,
    },
  ];

  const scopeLabel = DASHBOARD_SCOPE_LABELS[metrics.scope] ?? metrics.scope;

  return (
    <Box>
      <PageHeader
        title={`${user?.tenantName ?? metrics.tenantSlug} Helpdesk`}
        subtitle={`Live ticket metrics scoped to ${scopeLabel.toLowerCase()}.`}
        eyebrow={
          <Chip
            size="small"
            label={`${scopeLabel} • tenant: ${metrics.tenantSlug}`}
            sx={{ bgcolor: '#E8EEF5', color: '#0F2A4A', fontWeight: 600 }}
          />
        }
        actions={
          <>
            <Button component={RouterLink} to="/tickets" variant="outlined">
              View All Tickets
            </Button>
            <Button
              component={RouterLink}
              to="/tickets/new"
              variant="contained"
              startIcon={<AddCircleOutlineIcon fontSize="small" />}
            >
              Create Ticket
            </Button>
          </>
        }
      />

      {/* 7 KPI Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {kpiItems.map((item) => (
          <Grid key={item.label} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
            <Card sx={{ height: '100%' }}>
              <CardContent sx={{ p: 2.25 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      {item.label}
                    </Typography>
                    <Typography
                      variant="h4"
                      sx={{ mt: 0.75, color: 'text.primary', fontWeight: 700 }}
                      data-testid={`kpi-${item.label.toLowerCase().replaceAll(/\s+/g, '-')}`}
                    >
                      {item.value}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 38,
                      height: 38,
                      borderRadius: 2,
                      bgcolor: item.iconBg,
                      color: item.accent,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {item.icon}
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Status & Priority Visualizations */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.75 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Box>
                  <Typography variant="h6">Workflow Status Breakdown</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Distribution across linear MVP workflow stages
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                  Closed: {metrics.closedTickets}
                </Typography>
              </Stack>

              <Stack spacing={2}>
                {STATUS_ORDER.map((status) => {
                  const count = metrics.countsByStatus[status] ?? 0;
                  const pct = metrics.totalTickets > 0 ? Math.round((count / totalForPercent) * 100) : 0;
                  return (
                    <Box key={status}>
                      <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                        <Typography variant="body2" fontWeight={500}>
                          {STATUS_LABELS[status]}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" fontWeight={600}>
                          {count} ({pct}%)
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={pct}
                        sx={{
                          height: 8,
                          borderRadius: 4,
                          bgcolor: '#EEF2F6',
                          '& .MuiLinearProgress-bar': {
                            borderRadius: 4,
                            bgcolor: STATUS_BAR_COLORS[status],
                          },
                        }}
                      />
                    </Box>
                  );
                })}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.75 }}>
              <Box sx={{ mb: 2 }}>
                <Typography variant="h6">Priority Distribution</Typography>
                <Typography variant="caption" color="text.secondary">
                  Current workload urgency across accessible tickets
                </Typography>
              </Box>

              <Stack spacing={2.25}>
                {PRIORITY_ORDER.map((priority) => {
                  const count = metrics.countsByPriority[priority] ?? 0;
                  const pct = metrics.totalTickets > 0 ? Math.round((count / totalForPercent) * 100) : 0;
                  return (
                    <Box key={priority}>
                      <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                        <Typography variant="body2" fontWeight={500}>
                          {PRIORITY_LABELS[priority]}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" fontWeight={600}>
                          {count} ({pct}%)
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={pct}
                        sx={{
                          height: 8,
                          borderRadius: 4,
                          bgcolor: '#EEF2F6',
                          '& .MuiLinearProgress-bar': {
                            borderRadius: 4,
                            bgcolor: PRIORITY_BAR_COLORS[priority],
                          },
                        }}
                      />
                    </Box>
                  );
                })}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Recent Tickets Snapshot */}
      <Card>
        <CardContent sx={{ p: 2.75, pb: 1.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="h6">Recent Tickets</Typography>
              <Typography variant="caption" color="text.secondary">
                Latest support tickets returned for your authenticated session
              </Typography>
            </Box>
            <Button component={RouterLink} to="/tickets" size="small">
              Open Queue
            </Button>
          </Stack>
        </CardContent>
        <Divider />

        {recentTicketsQuery.isLoading ? (
          <LoadingState label="Loading recent tickets..." minHeight={160} />
        ) : recentTicketsQuery.isError ? (
          <Box sx={{ p: 2.5 }}>
            <ErrorState
              error={recentTicketsQuery.error}
              compact
              onRetry={() => {
                void recentTicketsQuery.refetch();
              }}
            />
          </Box>
        ) : !recentTicketsQuery.data || recentTicketsQuery.data.content.length === 0 ? (
          <Box sx={{ p: 3 }}>
            <EmptyState
              title="No tickets yet"
              description="Submit a support ticket to begin tracking workflow progress and audit activity."
              action={
                <Button component={RouterLink} to="/tickets/new" variant="contained">
                  Create First Ticket
                </Button>
              }
            />
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Ticket #</TableCell>
                  <TableCell>Subject</TableCell>
                  <TableCell>Priority</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Assignee</TableCell>
                  <TableCell>Created</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {recentTicketsQuery.data.content.map((ticket) => (
                  <TableRow key={ticket.id} hover>
                    <TableCell>
                      <Typography
                        component={RouterLink}
                        to={`/tickets/${ticket.id}`}
                        variant="body2"
                        sx={{
                          fontFamily: '"JetBrains Mono", monospace',
                          fontWeight: 600,
                          color: 'secondary.main',
                          textDecoration: 'none',
                          '&:hover': { textDecoration: 'underline' },
                        }}
                      >
                        {formatTicketNumber(ticket.ticketNumber)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        component={RouterLink}
                        to={`/tickets/${ticket.id}`}
                        variant="body2"
                        sx={{
                          fontWeight: 600,
                          color: 'text.primary',
                          textDecoration: 'none',
                          '&:hover': { color: 'secondary.main' },
                        }}
                      >
                        {ticket.title}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <PriorityChip priority={ticket.priority} />
                    </TableCell>
                    <TableCell>
                      <StatusChip status={ticket.status} />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color={ticket.currentAssignee ? 'text.primary' : 'text.secondary'}>
                        {ticket.currentAssignee?.fullName ?? 'Unassigned'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {formatDate(ticket.createdAt)}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>
    </Box>
  );
}
