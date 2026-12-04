import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import ClearIcon from '@mui/icons-material/Clear';
import SearchIcon from '@mui/icons-material/Search';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  FormControlLabel,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { PageHeader } from '@/components/PageHeader';
import { PriorityChip } from '@/components/PriorityChip';
import { StatusChip } from '@/components/StatusChip';
import { PRIORITY_OPTIONS, WORKFLOW_STAGES } from '@/features/tickets/ticketWorkflow';
import { useTicketsList } from '@/features/tickets/useTickets';
import { useAuth } from '@/hooks/useAuth';
import type {
  SortDirection,
  TicketListQueryParams,
  TicketPriority,
  TicketSortField,
  TicketStatus,
} from '@/types/api';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  formatDateTime,
  formatTicketNumber,
} from '@/utils/formatters';

export function TicketsListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState<TicketStatus | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | ''>('');
  const [assignedToMe, setAssignedToMe] = useState(false);
  const [sortBy, setSortBy] = useState<TicketSortField>('createdAt');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [searchTerm, setSearchTerm] = useState('');

  const queryParams: TicketListQueryParams = {
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(priorityFilter ? { priority: priorityFilter } : {}),
    ...(assignedToMe ? { assignedToMe: true } : {}),
    page,
    size,
    sortBy,
    sortDir,
  };

  const ticketsQuery = useTicketsList(queryParams);

  const visibleTickets = useMemo(() => {
    const rows = ticketsQuery.data?.content ?? [];
    const term = searchTerm.trim().toLowerCase();
    if (!term) return rows;

    return rows.filter((ticket) => {
      const ticketRef = formatTicketNumber(ticket.ticketNumber).toLowerCase();
      return (
        ticketRef.includes(term) ||
        ticket.id.toLowerCase().includes(term) ||
        ticket.title.toLowerCase().includes(term) ||
        (ticket.createdBy?.fullName.toLowerCase().includes(term) ?? false) ||
        (ticket.createdBy?.email.toLowerCase().includes(term) ?? false) ||
        (ticket.currentAssignee?.fullName.toLowerCase().includes(term) ?? false)
      );
    });
  }, [searchTerm, ticketsQuery.data?.content]);

  const hasActiveFilters = Boolean(statusFilter || priorityFilter || assignedToMe || searchTerm.trim());

  const handleClearFilters = () => {
    setStatusFilter('');
    setPriorityFilter('');
    setAssignedToMe(false);
    setSearchTerm('');
    setPage(0);
  };

  return (
    <Box>
      <PageHeader
        title="Support Tickets"
        subtitle={
          user?.role === 'TENANT_ADMIN'
            ? `All support tickets in ${user.tenantName}.`
            : user?.role === 'AGENT'
              ? `Tickets assigned to or submitted by you in ${user.tenantName}.`
              : `Support tickets submitted by you in ${user?.tenantName ?? 'your workspace'}.`
        }
        actions={
          <Button
            component={RouterLink}
            to="/tickets/new"
            variant="contained"
            startIcon={<AddCircleOutlineIcon fontSize="small" />}
          >
            New Ticket
          </Button>
        }
      />

      {/* Filter Toolbar */}
      <Card sx={{ mb: 2.5 }}>
        <CardContent sx={{ p: 2 }}>
          <Stack
            direction={{ xs: 'column', lg: 'row' }}
            spacing={1.5}
            alignItems={{ xs: 'stretch', lg: 'center' }}
          >
            <TextField
              size="small"
              placeholder="Search ticket #, subject, requester, or assignee..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              sx={{ flexGrow: 1, minWidth: 240 }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                  endAdornment: searchTerm ? (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        aria-label="Clear search"
                        onClick={() => setSearchTerm('')}
                      >
                        <ClearIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ) : null,
                },
              }}
            />

            <FormControl size="small" sx={{ minWidth: 145 }}>
              <InputLabel id="filter-status-label">Status</InputLabel>
              <Select
                labelId="filter-status-label"
                label="Status"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value as TicketStatus | '');
                  setPage(0);
                }}
              >
                <MenuItem value="">All Statuses</MenuItem>
                {WORKFLOW_STAGES.map((status) => (
                  <MenuItem key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 145 }}>
              <InputLabel id="filter-priority-label">Priority</InputLabel>
              <Select
                labelId="filter-priority-label"
                label="Priority"
                value={priorityFilter}
                onChange={(event) => {
                  setPriorityFilter(event.target.value as TicketPriority | '');
                  setPage(0);
                }}
              >
                <MenuItem value="">All Priorities</MenuItem>
                {PRIORITY_OPTIONS.map((priority) => (
                  <MenuItem key={priority} value={priority}>
                    {PRIORITY_LABELS[priority]}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 175 }}>
              <InputLabel id="sort-tickets-label">Sort By</InputLabel>
              <Select
                labelId="sort-tickets-label"
                label="Sort By"
                value={`${sortBy}:${sortDir}`}
                onChange={(event) => {
                  const [nextField, nextDir] = event.target.value.split(':') as [
                    TicketSortField,
                    SortDirection,
                  ];
                  setSortBy(nextField);
                  setSortDir(nextDir);
                  setPage(0);
                }}
              >
                <MenuItem value="createdAt:desc">Newest First</MenuItem>
                <MenuItem value="createdAt:asc">Oldest First</MenuItem>
                <MenuItem value="updatedAt:desc">Recently Updated</MenuItem>
                <MenuItem value="ticketNumber:desc">Ticket # (High-Low)</MenuItem>
                <MenuItem value="ticketNumber:asc">Ticket # (Low-High)</MenuItem>
                <MenuItem value="priority:desc">Priority</MenuItem>
                <MenuItem value="status:asc">Status</MenuItem>
              </Select>
            </FormControl>

            {user?.role !== 'REQUESTER' ? (
              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    checked={assignedToMe}
                    onChange={(event) => {
                      setAssignedToMe(event.target.checked);
                      setPage(0);
                    }}
                  />
                }
                label={<Typography variant="body2">Assigned to me</Typography>}
                sx={{ ml: 0.5, whiteSpace: 'nowrap' }}
              />
            ) : null}

            {hasActiveFilters ? (
              <Button size="small" color="inherit" onClick={handleClearFilters}>
                Reset
              </Button>
            ) : null}
          </Stack>
        </CardContent>
      </Card>

      {/* Ticket Table */}
      {ticketsQuery.isLoading ? (
        <LoadingState label="Loading tickets..." />
      ) : ticketsQuery.isError ? (
        <ErrorState
          error={ticketsQuery.error}
          title="Unable to load tickets"
          onRetry={() => {
            void ticketsQuery.refetch();
          }}
        />
      ) : visibleTickets.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No matching tickets' : 'No tickets found'}
          description={
            hasActiveFilters
              ? 'Adjust or reset your status, priority, or search filters to view tickets.'
              : 'Create a new support ticket to get started.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="outlined" onClick={handleClearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button component={RouterLink} to="/tickets/new" variant="contained">
                Create Ticket
              </Button>
            )
          }
        />
      ) : (
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Ticket #</TableCell>
                  <TableCell>Subject</TableCell>
                  <TableCell>Priority</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Requester</TableCell>
                  <TableCell>Assignee</TableCell>
                  <TableCell>Created</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visibleTickets.map((ticket) => (
                  <TableRow
                    key={ticket.id}
                    hover
                    onClick={() => navigate(`/tickets/${ticket.id}`)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography
                        component={RouterLink}
                        to={`/tickets/${ticket.id}`}
                        onClick={(event) => event.stopPropagation()}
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
                    <TableCell sx={{ maxWidth: 340 }}>
                      <Typography variant="body2" fontWeight={600} color="text.primary" noWrap>
                        {ticket.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" noWrap display="block">
                        {ticket.description}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <PriorityChip priority={ticket.priority} />
                    </TableCell>
                    <TableCell>
                      <StatusChip status={ticket.status} />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>
                        {ticket.createdBy?.fullName ?? ticket.createdByUserId}
                      </Typography>
                      {ticket.createdBy?.email ? (
                        <Typography variant="caption" color="text.secondary">
                          {ticket.createdBy.email}
                        </Typography>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      {ticket.currentAssignee ? (
                        <Box>
                          <Typography variant="body2" fontWeight={500}>
                            {ticket.currentAssignee.fullName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {ticket.currentAssignee.email}
                          </Typography>
                        </Box>
                      ) : (
                        <Chip
                          size="small"
                          label="Unassigned"
                          variant="outlined"
                          sx={{ color: 'text.secondary', borderColor: 'divider' }}
                        />
                      )}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography variant="body2" color="text.secondary">
                        {formatDateTime(ticket.createdAt)}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            component="div"
            count={ticketsQuery.data?.totalElements ?? 0}
            page={ticketsQuery.data?.page ?? page}
            onPageChange={(_event, nextPage) => setPage(nextPage)}
            rowsPerPage={ticketsQuery.data?.size ?? size}
            onRowsPerPageChange={(event) => {
              setSize(Number.parseInt(event.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[10, 20, 50]}
          />
        </Card>
      )}
    </Box>
  );
}
