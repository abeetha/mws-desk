import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import { Alert, AlertTitle, Box, Button, Paper, Stack, Typography } from '@mui/material';
import { normalizeApiError } from '@/api/errors';

interface ErrorStateProps {
  error: unknown;
  title?: string;
  onRetry?: () => void;
  onBack?: () => void;
  backLabel?: string;
  compact?: boolean;
}

export function ErrorState({
  error,
  title,
  onRetry,
  onBack,
  backLabel = 'Go Back',
  compact = false,
}: ErrorStateProps) {
  const normalized = normalizeApiError(error);

  const resolvedTitle =
    title ??
    (normalized.status === 403
      ? 'Access Restricted'
      : normalized.status === 404
        ? 'Resource Not Found'
        : normalized.status === 401
          ? 'Session Required'
          : 'Unable to Load Data');

  if (compact) {
    return (
      <Alert
        severity={normalized.status === 403 || normalized.status === 404 ? 'warning' : 'error'}
        action={
          onRetry ? (
            <Button color="inherit" size="small" onClick={onRetry}>
              Retry
            </Button>
          ) : undefined
        }
      >
        <AlertTitle>{resolvedTitle}</AlertTitle>
        {normalized.message}
      </Alert>
    );
  }

  const icon =
    normalized.status === 403 ? (
      <LockOutlinedIcon sx={{ fontSize: 40, color: 'warning.main' }} />
    ) : normalized.status === 404 ? (
      <SearchOffIcon sx={{ fontSize: 40, color: 'text.secondary' }} />
    ) : (
      <ErrorOutlineIcon sx={{ fontSize: 40, color: 'error.main' }} />
    );

  return (
    <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }} role="alert">
      <Stack spacing={1.5} alignItems="center" maxWidth={480} mx="auto">
        {icon}
        <Typography variant="h6" color="text.primary">
          {resolvedTitle}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {normalized.message}
        </Typography>
        <Box sx={{ pt: 1, display: 'flex', gap: 1.5 }}>
          {onBack ? (
            <Button variant="outlined" onClick={onBack}>
              {backLabel}
            </Button>
          ) : null}
          {onRetry ? (
            <Button variant="contained" onClick={onRetry}>
              Try Again
            </Button>
          ) : null}
        </Box>
      </Stack>
    </Paper>
  );
}
