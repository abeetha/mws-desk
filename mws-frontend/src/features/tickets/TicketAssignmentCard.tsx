import { zodResolver } from '@hookform/resolvers/zod';
import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { normalizeApiError } from '@/api/errors';
import { FormSelectField, type SelectOption } from '@/components/FormSelectField';
import { FormTextField } from '@/components/FormTextField';
import { LoadingState } from '@/components/LoadingState';
import {
  assignTicketSchema,
  type AssignTicketFormValues,
} from '@/features/tickets/ticketSchemas';
import { canUserAssignTicket } from '@/features/tickets/ticketWorkflow';
import { useAssignTicket } from '@/features/tickets/useTickets';
import { useTenantUsers } from '@/features/users/useTenantUsers';
import { useAuth } from '@/hooks/useAuth';
import { useNotification } from '@/hooks/useNotification';
import type { TicketResponse } from '@/types/api';
import { ROLE_LABELS } from '@/utils/formatters';

interface TicketAssignmentCardProps {
  ticket: TicketResponse;
}

export function TicketAssignmentCard({ ticket }: TicketAssignmentCardProps) {
  const { user } = useAuth();
  const { notifySuccess } = useNotification();
  const assignMutation = useAssignTicket(ticket.id);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const canAssign = canUserAssignTicket(user, ticket);
  const tenantUsersQuery = useTenantUsers(undefined, canAssign);

  const eligibleAssignees = useMemo(() => {
    const members = tenantUsersQuery.data ?? [];
    return members.filter(
      (member) =>
        member.userActive &&
        member.membershipStatus === 'ACTIVE' &&
        (member.role === 'AGENT' || member.role === 'TENANT_ADMIN')
    );
  }, [tenantUsersQuery.data]);

  const assigneeOptions: SelectOption<string>[] = useMemo(
    () =>
      eligibleAssignees.map((member) => ({
        value: member.userId,
        label: `${member.fullName} — ${ROLE_LABELS[member.role]} (${member.email})`,
      })),
    [eligibleAssignees]
  );

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<AssignTicketFormValues>({
    resolver: zodResolver(assignTicketSchema),
    defaultValues: {
      assigneeUserId: ticket.currentAssigneeUserId ?? '',
      note: '',
    },
  });

  useEffect(() => {
    reset({
      assigneeUserId: ticket.currentAssigneeUserId ?? '',
      note: '',
    });
  }, [reset, ticket.currentAssigneeUserId]);

  const onSubmit = async (values: AssignTicketFormValues) => {
    setSubmitError(null);
    try {
      await assignMutation.mutateAsync({
        assigneeUserId: values.assigneeUserId,
        ...(values.note?.trim() ? { note: values.note.trim() } : {}),
      });
      notifySuccess(
        ticket.currentAssigneeUserId
          ? 'Ticket reassigned successfully.'
          : 'Support agent assigned successfully.'
      );
      reset({ assigneeUserId: values.assigneeUserId, note: '' });
    } catch (error) {
      setSubmitError(normalizeApiError(error).message);
    }
  };

  if (user?.role !== 'TENANT_ADMIN') {
    return null;
  }

  return (
    <Card>
      <CardContent sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
          <AssignmentIndOutlinedIcon fontSize="small" color="primary" />
          <Typography variant="h6">Agent Assignment</Typography>
        </Stack>
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
          Assign an active Support Agent or Tenant Admin within {user.tenantName}.
        </Typography>
        <Divider sx={{ mb: 2 }} />

        {!canAssign ? (
          <Alert severity="info">
            Assignment is locked while a ticket is in {ticket.status} status.
          </Alert>
        ) : tenantUsersQuery.isLoading ? (
          <LoadingState label="Loading eligible agents..." minHeight={90} />
        ) : tenantUsersQuery.isError ? (
          <Alert severity="error">{normalizeApiError(tenantUsersQuery.error).message}</Alert>
        ) : (
          <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <Stack spacing={2}>
              {submitError ? (
                <Alert severity="error" role="alert">
                  {submitError}
                </Alert>
              ) : null}

              <FormSelectField
                name="assigneeUserId"
                control={control}
                label="Support Agent"
                options={assigneeOptions}
                size="small"
                disabled={isSubmitting || assignMutation.isPending || assigneeOptions.length === 0}
                helperText={
                  assigneeOptions.length === 0
                    ? 'No active eligible agents found in this tenant.'
                    : undefined
                }
              />

              <FormTextField
                name="note"
                control={control}
                label="Assignment Note (optional)"
                placeholder="Context for handover or SLA priority..."
                size="small"
                multiline
                minRows={2}
                maxRows={3}
                disabled={isSubmitting || assignMutation.isPending}
                slotProps={{ htmlInput: { maxLength: 1000 } }}
              />

              <Button
                type="submit"
                variant="contained"
                fullWidth
                disabled={isSubmitting || assignMutation.isPending || assigneeOptions.length === 0}
              >
                {isSubmitting || assignMutation.isPending
                  ? 'Assigning...'
                  : ticket.currentAssigneeUserId
                    ? 'Reassign Agent'
                    : 'Assign Agent'}
              </Button>
            </Stack>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
