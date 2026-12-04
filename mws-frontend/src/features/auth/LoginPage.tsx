import { zodResolver } from '@hookform/resolvers/zod';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import {
  Alert,
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useNavigate } from 'react-router-dom';
import { normalizeApiError } from '@/api/errors';
import { FormTextField } from '@/components/FormTextField';
import { loginSchema, type LoginFormValues } from '@/features/auth/loginSchema';
import { useAuth } from '@/hooks/useAuth';
import { useNotification } from '@/hooks/useNotification';

export function LoginPage() {
  const navigate = useNavigate();
  const { isAuthenticated, login, sessionNotice, clearSessionNotice } = useAuth();
  const { notifySuccess } = useNotification();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      tenantSlug: '',
      email: '',
      password: '',
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitError(null);
    clearSessionNotice();
    try {
      const verifiedUser = await login({
        tenantSlug: values.tenantSlug.trim().toLowerCase(),
        email: values.email.trim(),
        password: values.password,
      });
      notifySuccess(`Signed in to ${verifiedUser.tenantName}`);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const apiError = normalizeApiError(error);
      setSubmitError(apiError.message);
      if (apiError.fieldErrors) {
        for (const [field, message] of Object.entries(apiError.fieldErrors)) {
          if (field === 'email' || field === 'password' || field === 'tenantSlug') {
            setError(field, { type: 'server', message });
          }
        }
      }
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '5fr 7fr' },
        bgcolor: 'background.default',
      }}
    >
      {/* Left Enterprise Brand Panel */}
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: 6,
          background: 'linear-gradient(160deg, #081A30 0%, #0F2A4A 58%, #183E6B 100%)',
          color: '#FFFFFF',
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              bgcolor: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SupportAgentOutlinedIcon sx={{ color: '#7DD3FC' }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.1 }}>
              MWS Desk
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              Multi-Tenant Helpdesk &amp; Workflow SaaS
            </Typography>
          </Box>
        </Stack>

        <Box sx={{ my: 'auto', maxWidth: 420 }}>
          <Typography
            variant="h4"
            sx={{ fontWeight: 700, color: '#FFFFFF', mb: 2, lineHeight: 1.25 }}
          >
            Tenant-isolated support operations built for enterprise reliability.
          </Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.78)', mb: 4, lineHeight: 1.7 }}>
            Authenticate into your organization&apos;s isolated workspace to triage incidents,
            coordinate support agents, enforce linear resolution workflows, and review complete
            audit histories.
          </Typography>

          <Stack spacing={2.5}>
            <Stack direction="row" spacing={1.5} alignItems="flex-start">
              <ShieldOutlinedIcon sx={{ color: '#7DD3FC', mt: 0.25 }} fontSize="small" />
              <Box>
                <Typography variant="subtitle2" sx={{ color: '#FFFFFF' }}>
                  Server-Verified Tenant Identity
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.72)' }}>
                  Each session is cryptographically bound to one active tenant verified via{' '}
                  <code>/api/v1/auth/me</code>.
                </Typography>
              </Box>
            </Stack>
            <Stack direction="row" spacing={1.5} alignItems="flex-start">
              <VerifiedUserOutlinedIcon sx={{ color: '#7DD3FC', mt: 0.25 }} fontSize="small" />
              <Box>
                <Typography variant="subtitle2" sx={{ color: '#FFFFFF' }}>
                  In-Memory Session Security
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.72)' }}>
                  Access tokens stay strictly in memory, revoke on sign-out, and purge all cached
                  workspace data between sessions.
                </Typography>
              </Box>
            </Stack>
          </Stack>
        </Box>

        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)' }}>
          To access a different tenant organization, sign out and authenticate with that
          organization&apos;s credentials.
        </Typography>
      </Box>

      {/* Right Login Card */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: { xs: 2.5, sm: 4 },
        }}
      >
        <Paper
          variant="outlined"
          sx={{
            width: '100%',
            maxWidth: 440,
            p: { xs: 3, sm: 4.5 },
            borderRadius: 3,
            boxShadow: '0 8px 30px rgba(15, 42, 74, 0.08)',
          }}
        >
          <Stack spacing={3}>
            <Box>
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                sx={{ display: { xs: 'flex', md: 'none' }, mb: 2 }}
              >
                <SupportAgentOutlinedIcon color="primary" />
                <Typography variant="subtitle1" fontWeight={700} color="primary">
                  MWS Desk
                </Typography>
              </Stack>
              <Typography variant="h5" component="h1" color="text.primary">
                Sign in to your workspace
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                Enter your organization slug and account credentials to start a verified session.
              </Typography>
            </Box>

            {sessionNotice ? (
              <Alert severity="warning" onClose={clearSessionNotice}>
                {sessionNotice}
              </Alert>
            ) : null}

            {submitError ? (
              <Alert severity="error" role="alert">
                {submitError}
              </Alert>
            ) : null}

            <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
              <Stack spacing={2.25}>
                <FormTextField
                  name="tenantSlug"
                  control={control}
                  label="Tenant Slug"
                  placeholder="e.g. acme"
                  autoComplete="organization"
                  disabled={isSubmitting}
                  helperText="Organization workspace identifier validated by the server."
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <BusinessOutlinedIcon fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <FormTextField
                  name="email"
                  control={control}
                  label="Email"
                  type="email"
                  placeholder="name@organization.local"
                  autoComplete="username"
                  disabled={isSubmitting}
                />

                <FormTextField
                  name="password"
                  control={control}
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  disabled={isSubmitting}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockOutlinedIcon fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            onClick={() => setShowPassword((prev) => !prev)}
                            edge="end"
                            size="small"
                          >
                            {showPassword ? (
                              <VisibilityOffOutlinedIcon fontSize="small" />
                            ) : (
                              <VisibilityOutlinedIcon fontSize="small" />
                            )}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  fullWidth
                  disabled={isSubmitting}
                  sx={{ py: 1.25, mt: 0.5 }}
                >
                  {isSubmitting ? 'Signing in...' : 'Sign In'}
                </Button>
              </Stack>
            </Box>

            <Divider />

            <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.6 }}>
              Security Notice: Your active tenant and permissions are enforced server-side from your
              verified JWT principal. Switching organizations requires signing out first.
            </Typography>
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
}
