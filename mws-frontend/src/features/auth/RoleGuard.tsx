import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { Button, Paper, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import type { RoleCode } from '@/types/api';

interface RoleGuardProps {
  allowedRoles: readonly RoleCode[];
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * Usability-only UI guard. Backend authorization remains the authoritative security boundary.
 */
export function RoleGuard({ allowedRoles, children, fallback = null }: RoleGuardProps) {
  const { user } = useAuth();
  if (!user || !allowedRoles.includes(user.role)) {
    return <>{fallback}</>;
  }
  return <>{children}</>;
}

interface RoleRouteGuardProps {
  allowedRoles: readonly RoleCode[];
  children: ReactNode;
}

export function RoleRouteGuard({ allowedRoles, children }: RoleRouteGuardProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <Paper variant="outlined" sx={{ p: 5, textAlign: 'center', maxWidth: 520, mx: 'auto', mt: 4 }}>
        <Stack spacing={1.5} alignItems="center">
          <LockOutlinedIcon sx={{ fontSize: 44, color: 'warning.main' }} />
          <Typography variant="h6">Restricted Workspace Section</Typography>
          <Typography variant="body2" color="text.secondary">
            Your current role does not have access to this administration section. Contact your
            Tenant Administrator if you require elevated privileges.
          </Typography>
          <Button variant="contained" onClick={() => navigate('/dashboard')} sx={{ mt: 1 }}>
            Return to Dashboard
          </Button>
        </Stack>
      </Paper>
    );
  }

  return <>{children}</>;
}
