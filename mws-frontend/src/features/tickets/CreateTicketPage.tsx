import { zodResolver } from '@hookform/resolvers/zod';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import { Alert, Box, Button, Card, CardContent, Chip, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { normalizeApiError } from '@/api/errors';
import { FormSelectField, type SelectOption } from '@/components/FormSelectField';
import { FormTextField } from '@/components/FormTextField';
import { PageHeader } from '@/components/PageHeader';
import {
  createTicketSchema,
  type CreateTicketFormValues,
} from '@/features/tickets/ticketSchemas';
import { useCreateTicket } from '@/features/tickets/useTickets';
import { useAuth } from '@/hooks/useAuth';
import { useNotification } from '@/hooks/useNotification';
import type { TicketPriority } from '@/types/api';
import { PRIORITY_LABELS, formatTicketNumber } from '@/utils/formatters';

const PRIORITY_SELECT_OPTIONS: readonly SelectOption<TicketPriority>[] = [
  { value: 'LOW', label: `${PRIORITY_LABELS.LOW} — Minor request or general question` },
  { value: 'MEDIUM', label: `${PRIORITY_LABELS.MEDIUM} — Standard operational issue` },
  { value: 'HIGH', label: `${PRIORITY_LABELS.HIGH} — Major workflow degradation` },
  { value: 'URGENT', label: `${PRIORITY_LABELS.URGENT} — Critical outage or SLA impact` },
];

export function CreateTicketPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { notifySuccess } = useNotification();
  const createTicketMutation = useCreateTicket();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    watch,
    formState: { isSubmitting },
  } = useForm<CreateTicketFormValues>({
    resolver: zodResolver(createTicketSchema),
    defaultValues: {
      title: '',
      description: '',
      priority: 'MEDIUM',
    },
  });

  const titleValue = watch('title');
  const descriptionValue = watch('description');

  const onSubmit = async (values: CreateTicketFormValues) => {
    setSubmitError(null);
    try {
      const created = await createTicketMutation.mutateAsync({
        title: values.title.trim(),
        description: values.description.trim(),
        priority: values.priority,
      });
      notifySuccess(`Ticket ${formatTicketNumber(created.ticketNumber)} created successfully.`);
      navigate(`/tickets/${created.id}`, { replace: true });
    } catch (error) {
      const apiError = normalizeApiError(error);
      setSubmitError(apiError.message);
      if (apiError.fieldErrors) {
        for (const [field, message] of Object.entries(apiError.fieldErrors)) {
          if (field === 'title' || field === 'description' || field === 'priority') {
            setError(field, { type: 'server', message });
          }
        }
      }
    }
  };

  return (
    <Box maxWidth={820}>
      <PageHeader
        title="Create Support Ticket"
        subtitle="Submit a new incident or service request. Your tenant workspace is assigned automatically by the server."
        eyebrow={
          <Button
            component={RouterLink}
            to="/tickets"
            size="small"
            startIcon={<ArrowBackIcon fontSize="small" />}
            sx={{ px: 0 }}
          >
            Back to Tickets
          </Button>
        }
      />

      <Card>
        <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
          <Stack spacing={2.5}>
            {user ? (
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: '#F8FAFC',
                  border: '1px solid',
                  borderColor: 'divider',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 1,
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center">
                  <BusinessOutlinedIcon fontSize="small" color="primary" />
                  <Typography variant="body2" color="text.secondary">
                    Workspace:{' '}
                    <Box component="span" fontWeight={600} color="text.primary">
                      {user.tenantName}
                    </Box>
                  </Typography>
                </Stack>
                <Chip
                  size="small"
                  label={`Requester: ${user.fullName}`}
                  sx={{ bgcolor: '#E8EEF5', color: '#0F2A4A' }}
                />
              </Box>
            ) : null}

            {submitError ? (
              <Alert severity="error" role="alert">
                {submitError}
              </Alert>
            ) : null}

            <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
              <Stack spacing={2.5}>
                <FormTextField
                  name="title"
                  control={control}
                  label="Subject"
                  placeholder="Concise summary of the issue or request"
                  disabled={isSubmitting || createTicketMutation.isPending}
                  helperText={`${titleValue.length}/200 characters`}
                  slotProps={{ htmlInput: { maxLength: 200 } }}
                />

                <FormSelectField
                  name="priority"
                  control={control}
                  label="Priority"
                  options={PRIORITY_SELECT_OPTIONS}
                  disabled={isSubmitting || createTicketMutation.isPending}
                />

                <FormTextField
                  name="description"
                  control={control}
                  label="Description"
                  placeholder="Include impact, affected systems, reproduction steps, and error messages..."
                  multiline
                  minRows={6}
                  maxRows={14}
                  disabled={isSubmitting || createTicketMutation.isPending}
                  helperText={`${descriptionValue.length}/10000 characters`}
                  slotProps={{ htmlInput: { maxLength: 10000 } }}
                />

                <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ pt: 1 }}>
                  <Button
                    component={RouterLink}
                    to="/tickets"
                    variant="outlined"
                    color="inherit"
                    disabled={isSubmitting || createTicketMutation.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={<SendOutlinedIcon fontSize="small" />}
                    disabled={isSubmitting || createTicketMutation.isPending}
                  >
                    {isSubmitting || createTicketMutation.isPending
                      ? 'Submitting...'
                      : 'Submit Ticket'}
                  </Button>
                </Stack>
              </Stack>
            </Box>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
