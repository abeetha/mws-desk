import { zodResolver } from '@hookform/resolvers/zod';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { getErrorMessage, normalizeApiError } from '@/api/errors';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { FormSelectField, type SelectOption } from '@/components/FormSelectField';
import { FormTextField } from '@/components/FormTextField';
import { LoadingState } from '@/components/LoadingState';
import { PageHeader } from '@/components/PageHeader';
import { RoleBadge } from '@/components/RoleBadge';
import {
  useCreateTenantUser,
  useTenantUsers,
  useUpdateMembershipStatus,
} from '@/features/users/useTenantUsers';
import {
  createTenantUserSchema,
  type CreateTenantUserFormValues,
} from '@/features/users/userSchemas';
import { useAuth } from '@/hooks/useAuth';
import { useNotification } from '@/hooks/useNotification';
import type { MembershipStatus, RoleCode, TenantUserResponse } from '@/types/api';
import { MEMBERSHIP_STATUS_LABELS, ROLE_LABELS, formatDate } from '@/utils/formatters';

const ROLE_OPTIONS: readonly SelectOption<RoleCode>[] = [
  { value: 'REQUESTER', label: `${ROLE_LABELS.REQUESTER} — Submit and track own tickets` },
  { value: 'AGENT', label: `${ROLE_LABELS.AGENT} — Handle assigned tickets` },
  { value: 'TENANT_ADMIN', label: `${ROLE_LABELS.TENANT_ADMIN} — Full workspace administration` },
];

export function UsersManagementPage() {
  const { user: currentUser } = useAuth();
  const { notifySuccess, notifyError } = useNotification();

  const [roleFilter, setRoleFilter] = useState<RoleCode | ''>('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<{
    member: TenantUserResponse;
    nextStatus: MembershipStatus;
  } | null>(null);

  const usersQuery = useTenantUsers(roleFilter || undefined);
  const createUserMutation = useCreateTenantUser();
  const updateStatusMutation = useUpdateMembershipStatus();

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { isSubmitting },
  } = useForm<CreateTenantUserFormValues>({
    resolver: zodResolver(createTenantUserSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      role: 'AGENT',
    },
  });

  const handleOpenCreate = () => {
    setCreateError(null);
    reset({ fullName: '', email: '', password: '', role: 'AGENT' });
    setCreateDialogOpen(true);
  };

  const onCreateSubmit = async (values: CreateTenantUserFormValues) => {
    setCreateError(null);
    try {
      const created = await createUserMutation.mutateAsync({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
        role: values.role,
      });
      notifySuccess(`User ${created.fullName} added to ${currentUser?.tenantName ?? 'organization'}.`);
      setCreateDialogOpen(false);
    } catch (error) {
      const apiError = normalizeApiError(error);
      setCreateError(apiError.message);
      if (apiError.fieldErrors) {
        for (const [field, message] of Object.entries(apiError.fieldErrors)) {
          if (field === 'fullName' || field === 'email' || field === 'password' || field === 'role') {
            setError(field, { type: 'server', message });
          }
        }
      }
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!statusTarget) return;
    try {
      await updateStatusMutation.mutateAsync({
        userId: statusTarget.member.userId,
        status: statusTarget.nextStatus,
      });
      notifySuccess(
        `${statusTarget.member.fullName} is now ${MEMBERSHIP_STATUS_LABELS[statusTarget.nextStatus]}.`
      );
      setStatusTarget(null);
    } catch (error) {
      notifyError(getErrorMessage(error, 'Failed to update membership status.'));
    }
  };

  return (
    <Box>
      <PageHeader
        title="Tenant User Management"
        subtitle={`Manage members and roles scoped exclusively to ${currentUser?.tenantName ?? 'your organization'}.`}
        actions={
          <Button
            variant="contained"
            startIcon={<PersonAddAltOutlinedIcon fontSize="small" />}
            onClick={handleOpenCreate}
          >
            Add Member
          </Button>
        }
      />

      {/* Role Filter */}
      <Card sx={{ mb: 2.5 }}>
        <CardContent sx={{ p: 2 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'stretch', sm: 'center' }}
            spacing={2}
          >
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel id="users-role-filter-label">Filter by Role</InputLabel>
              <Select
                labelId="users-role-filter-label"
                label="Filter by Role"
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value as RoleCode | '')}
              >
                <MenuItem value="">All Roles</MenuItem>
                <MenuItem value="TENANT_ADMIN">{ROLE_LABELS.TENANT_ADMIN}</MenuItem>
                <MenuItem value="AGENT">{ROLE_LABELS.AGENT}</MenuItem>
                <MenuItem value="REQUESTER">{ROLE_LABELS.REQUESTER}</MenuItem>
              </Select>
            </FormControl>

            {usersQuery.data ? (
              <Typography variant="body2" color="text.secondary">
                Showing <strong>{usersQuery.data.length}</strong> member
                {usersQuery.data.length === 1 ? '' : 's'}
              </Typography>
            ) : null}
          </Stack>
        </CardContent>
      </Card>

      {/* Users Table */}
      {usersQuery.isLoading ? (
        <LoadingState label="Loading tenant members..." />
      ) : usersQuery.isError ? (
        <ErrorState
          error={usersQuery.error}
          title="Unable to load tenant users"
          onRetry={() => {
            void usersQuery.refetch();
          }}
        />
      ) : !usersQuery.data || usersQuery.data.length === 0 ? (
        <EmptyState
          title="No members found"
          description="No tenant members match the selected role filter."
          action={
            roleFilter ? (
              <Button variant="outlined" onClick={() => setRoleFilter('')}>
                Show All Roles
              </Button>
            ) : (
              <Button variant="contained" onClick={handleOpenCreate}>
                Add First Member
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
                  <TableCell>Member</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Membership Status</TableCell>
                  <TableCell>Account</TableCell>
                  <TableCell>Joined</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {usersQuery.data.map((member) => {
                  const isSelf = currentUser?.userId === member.userId;
                  const isSuspended = member.membershipStatus === 'SUSPENDED';
                  const nextStatus: MembershipStatus = isSuspended ? 'ACTIVE' : 'SUSPENDED';

                  return (
                    <TableRow key={member.tenantMembershipId} hover>
                      <TableCell>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography variant="body2" fontWeight={600}>
                            {member.fullName}
                          </Typography>
                          {isSelf ? (
                            <Chip size="small" label="You" variant="outlined" sx={{ height: 20 }} />
                          ) : null}
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          {member.email}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={member.role} />
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={MEMBERSHIP_STATUS_LABELS[member.membershipStatus]}
                          sx={
                            isSuspended
                              ? { bgcolor: '#FEE2E2', color: '#B91C1C', border: '1px solid #FECACA' }
                              : { bgcolor: '#DCFCE7', color: '#15803D', border: '1px solid #BBF7D0' }
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          color={member.userActive ? 'text.primary' : 'error.main'}
                        >
                          {member.userActive ? 'Active' : 'Inactive'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {formatDate(member.createdAt)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip
                          title={
                            isSelf && !isSuspended
                              ? 'Administrators cannot suspend their own membership'
                              : ''
                          }
                        >
                          <span>
                            <Button
                              size="small"
                              variant="outlined"
                              color={isSuspended ? 'success' : 'error'}
                              disabled={isSelf && !isSuspended}
                              startIcon={
                                isSuspended ? (
                                  <CheckCircleOutlineIcon fontSize="small" />
                                ) : (
                                  <BlockOutlinedIcon fontSize="small" />
                                )
                              }
                              onClick={() => setStatusTarget({ member, nextStatus })}
                            >
                              {isSuspended ? 'Activate' : 'Suspend'}
                            </Button>
                          </span>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* Create User Modal */}
      <Dialog
        open={createDialogOpen}
        onClose={createUserMutation.isPending ? undefined : () => setCreateDialogOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          Add Member to {currentUser?.tenantName ?? 'Organization'}
        </DialogTitle>
        <Box component="form" onSubmit={handleSubmit(onCreateSubmit)} noValidate>
          <DialogContent>
            <Stack spacing={2.25} sx={{ pt: 0.5 }}>
              {createError ? (
                <Alert severity="error" role="alert">
                  {createError}
                </Alert>
              ) : null}

              <FormTextField
                name="fullName"
                control={control}
                label="Full Name"
                placeholder="Jordan Blake"
                disabled={isSubmitting || createUserMutation.isPending}
              />

              <FormTextField
                name="email"
                control={control}
                label="Email Address"
                type="email"
                placeholder="jordan@organization.local"
                disabled={isSubmitting || createUserMutation.isPending}
              />

              <FormTextField
                name="password"
                control={control}
                label="Initial Password"
                type="password"
                helperText="Minimum 8 characters. Stored strictly as a BCrypt hash on the server."
                disabled={isSubmitting || createUserMutation.isPending}
              />

              <FormSelectField
                name="role"
                control={control}
                label="Workspace Role"
                options={ROLE_OPTIONS}
                disabled={isSubmitting || createUserMutation.isPending}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button
              onClick={() => setCreateDialogOpen(false)}
              color="inherit"
              disabled={isSubmitting || createUserMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={isSubmitting || createUserMutation.isPending}
            >
              {isSubmitting || createUserMutation.isPending ? 'Creating...' : 'Create Member'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Suspend / Activate Confirmation */}
      {statusTarget ? (
        <ConfirmDialog
          open={Boolean(statusTarget)}
          title={
            statusTarget.nextStatus === 'SUSPENDED'
              ? `Suspend ${statusTarget.member.fullName}?`
              : `Reactivate ${statusTarget.member.fullName}?`
          }
          description={
            statusTarget.nextStatus === 'SUSPENDED'
              ? 'Suspended members immediately lose API access to this tenant organization and cannot be assigned new tickets.'
              : 'Reactivating restores this member’s access according to their workspace role.'
          }
          confirmLabel={statusTarget.nextStatus === 'SUSPENDED' ? 'Suspend Member' : 'Activate Member'}
          confirmColor={statusTarget.nextStatus === 'SUSPENDED' ? 'error' : 'success'}
          isSubmitting={updateStatusMutation.isPending}
          onClose={() => setStatusTarget(null)}
          onConfirm={() => {
            void handleConfirmStatusChange();
          }}
        />
      ) : null}
    </Box>
  );
}
