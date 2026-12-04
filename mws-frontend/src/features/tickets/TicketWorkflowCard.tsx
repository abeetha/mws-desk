import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { getErrorMessage } from '@/api/errors';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatusChip } from '@/components/StatusChip';
import {
  WORKFLOW_STAGES,
  canUserAdvanceStatus,
  getNextPatchableStatus,
  getStatusActionLabel,
} from '@/features/tickets/ticketWorkflow';
import { useUpdateTicketStatus } from '@/features/tickets/useTickets';
import { useAuth } from '@/hooks/useAuth';
import { useNotification } from '@/hooks/useNotification';
import type { TicketResponse } from '@/types/api';
import { STATUS_LABELS } from '@/utils/formatters';

interface TicketWorkflowCardProps {
  ticket: TicketResponse;
}

export function TicketWorkflowCard({ ticket }: TicketWorkflowCardProps) {
  const { user } = useAuth();
  const { notifySuccess, notifyError } = useNotification();
  const updateStatusMutation = useUpdateTicketStatus(ticket.id);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const activeStepIndex = WORKFLOW_STAGES.indexOf(ticket.status);
  const nextStatus = getNextPatchableStatus(ticket.status);
  const canAdvance = canUserAdvanceStatus(user, ticket);

  const handleConfirmTransition = async (comment?: string) => {
    if (!nextStatus) return;
    try {
      await updateStatusMutation.mutateAsync({
        status: nextStatus,
        ...(comment ? { comment } : {}),
      });
      notifySuccess(`Ticket status updated to ${STATUS_LABELS[nextStatus]}.`);
      setConfirmOpen(false);
    } catch (error) {
      notifyError(getErrorMessage(error, 'Failed to update ticket status.'));
    }
  };

  return (
    <Card>
      <CardContent sx={{ p: 2.75 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={1}
          sx={{ mb: 2 }}
        >
          <Box>
            <Typography variant="h6">Workflow Progression</Typography>
            <Typography variant="caption" color="text.secondary">
              Linear one-way lifecycle enforced by the server workflow policy
            </Typography>
          </Box>
          <StatusChip status={ticket.status} />
        </Stack>

        <Stepper activeStep={activeStepIndex} alternativeLabel sx={{ py: 1.5 }}>
          {WORKFLOW_STAGES.map((stage, index) => (
            <Step key={stage} completed={index < activeStepIndex || ticket.status === 'CLOSED'}>
              <StepLabel>{STATUS_LABELS[stage]}</StepLabel>
            </Step>
          ))}
        </Stepper>

        <Divider sx={{ my: 2 }} />

        {ticket.status === 'CLOSED' ? (
          <Alert severity="success" icon={<CheckCircleOutlineIcon fontSize="inherit" />}>
            This ticket is closed. Reopening closed tickets is disabled in the current MVP workflow.
          </Alert>
        ) : ticket.status === 'OPEN' ? (
          <Alert severity="info" icon={<InfoOutlinedIcon fontSize="inherit" />}>
            {user?.role === 'TENANT_ADMIN'
              ? 'Assign an eligible support agent from this organization to advance the ticket from Open to Assigned.'
              : 'Waiting for a Tenant Administrator to assign this ticket to a support agent.'}
          </Alert>
        ) : canAdvance && nextStatus ? (
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'stretch', sm: 'center' }}
            spacing={1.5}
          >
            <Typography variant="body2" color="text.secondary">
              Next permitted stage:{' '}
              <Box component="span" fontWeight={700} color="text.primary">
                {STATUS_LABELS[nextStatus]}
              </Box>
            </Typography>
            <Button
              variant="contained"
              color={nextStatus === 'RESOLVED' ? 'success' : 'primary'}
              endIcon={<ArrowForwardIcon fontSize="small" />}
              disabled={updateStatusMutation.isPending}
              onClick={() => setConfirmOpen(true)}
            >
              {getStatusActionLabel(nextStatus)}
            </Button>
          </Stack>
        ) : (
          <Typography variant="body2" color="text.secondary">
            {user?.role === 'REQUESTER'
              ? 'Status transitions are managed by your assigned support agent or Tenant Administrator.'
              : 'Only the currently assigned support agent or a Tenant Administrator can advance this ticket.'}
          </Typography>
        )}

        {nextStatus ? (
          <ConfirmDialog
            open={confirmOpen}
            title={`Move ticket to ${STATUS_LABELS[nextStatus]}?`}
            description={
              nextStatus === 'CLOSED'
                ? 'Closing this ticket is final. Closed tickets cannot be reopened or edited.'
                : `Confirm transitioning this ticket from ${STATUS_LABELS[ticket.status]} to ${STATUS_LABELS[nextStatus]}. This change will be permanently recorded in the activity log.`
            }
            confirmLabel={getStatusActionLabel(nextStatus)}
            confirmColor={nextStatus === 'RESOLVED' ? 'success' : 'primary'}
            isSubmitting={updateStatusMutation.isPending}
            showCommentField
            commentLabel="Transition Comment (optional)"
            commentPlaceholder="Summarize actions taken or resolution notes..."
            onClose={() => setConfirmOpen(false)}
            onConfirm={(comment) => {
              void handleConfirmTransition(comment);
            }}
          />
        ) : null}
      </CardContent>
    </Card>
  );
}
