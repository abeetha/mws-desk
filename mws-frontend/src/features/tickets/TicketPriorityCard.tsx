import { zodResolver } from '@hookform/resolvers/zod';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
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
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { normalizeApiError } from '@/api/errors';
import { FormSelectField, type SelectOption } from '@/components/FormSelectField';
import { FormTextField } from '@/components/FormTextField';
import { PriorityChip } from '@/components/PriorityChip';
import {
  updatePrioritySchema,
  type UpdatePriorityFormValues,
} from '@/features/tickets/ticketSchemas';
import { PRIORITY_OPTIONS, canUserEditPriority } from '@/features/tickets/ticketWorkflow';
import { useUpdateTicketPriority } from '@/features/tickets/useTickets';
import { useAuth } from '@/hooks/useAuth';
import { useNotification } from '@/hooks/useNotification';
import type { TicketPriority, TicketResponse } from '@/types/api';
import { PRIORITY_LABELS } from '@/utils/formatters';

interface TicketPriorityCardProps {
  ticket: TicketResponse;
}

const PRIORITY_SELECT_ITEMS: readonly SelectOption<TicketPriority>[] = PRIORITY_OPTIONS.map(
  (priority) => ({
    value: priority,
    label: PRIORITY_LABELS[priority],
  })
);

export function TicketPriorityCard({ ticket }: TicketPriorityCardProps) {
  const { user } = useAuth();
  const { notifySuccess } = useNotification();
  const updatePriorityMutation = useUpdateTicketPriority(ticket.id);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const canEdit = canUserEditPriority(user, ticket);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting },
  } = useForm<UpdatePriorityFormValues>({
    resolver: zodResolver(updatePrioritySchema),
    defaultValues: {
      priority: ticket.priority,
      reason: '',
    },
  });

  useEffect(() => {
    reset({
      priority: ticket.priority,
      reason: '',
    });
  }, [reset, ticket.priority]);

  const selectedPriority = watch('priority');
  const isUnchanged = selectedPriority === ticket.priority;

  const onSubmit = async (values: UpdatePriorityFormValues) => {
    setSubmitError(null);
    try {
      await updatePriorityMutation.mutateAsync({
        priority: values.priority,
        ...(values.reason?.trim() ? { reason: values.reason.trim() } : {}),
      });
      notifySuccess(`Priority updated to ${PRIORITY_LABELS[values.priority]}.`);
      reset({ priority: values.priority, reason: '' });
    } catch (error) {
      setSubmitError(normalizeApiError(error).message);
    }
  };

  return (
    <Card>
      <CardContent sx={{ p: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <FlagOutlinedIcon fontSize="small" color="primary" />
            <Typography variant="h6">Priority</Typography>
          </Stack>
          <PriorityChip priority={ticket.priority} />
        </Stack>
        <Divider sx={{ mb: 2 }} />

        {canEdit ? (
          <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <Stack spacing={2}>
              {submitError ? (
                <Alert severity="error" role="alert">
                  {submitError}
                </Alert>
              ) : null}

              <FormSelectField
                name="priority"
                control={control}
                label="Priority Level"
                options={PRIORITY_SELECT_ITEMS}
                size="small"
                disabled={isSubmitting || updatePriorityMutation.isPending}
              />

              <FormTextField
                name="reason"
                control={control}
                label="Reason for Change (optional)"
                placeholder="Explain urgency or SLA escalation..."
                size="small"
                disabled={isSubmitting || updatePriorityMutation.isPending}
                slotProps={{ htmlInput: { maxLength: 500 } }}
              />

              <Button
                type="submit"
                variant="outlined"
                fullWidth
                disabled={isSubmitting || updatePriorityMutation.isPending || isUnchanged}
              >
                {isSubmitting || updatePriorityMutation.isPending
                  ? 'Updating...'
                  : 'Update Priority'}
              </Button>
            </Stack>
          </Box>
        ) : (
          <Typography variant="body2" color="text.secondary">
            {ticket.status === 'CLOSED'
              ? 'Priority cannot be changed after a ticket is closed.'
              : 'Priority can only be modified by a Tenant Administrator or the assigned Support Agent.'}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
