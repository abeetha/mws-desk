import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '@/api/usersApi';
import { useAuth } from '@/hooks/useAuth';
import type {
  CreateTenantUserRequest,
  MembershipStatus,
  RoleCode,
} from '@/types/api';

export const userKeys = {
  all: ['users'] as const,
  list: (tenantId: string | undefined, role?: RoleCode) =>
    ['users', 'list', tenantId ?? 'anonymous', role ?? 'ALL'] as const,
};

export function useTenantUsers(role?: RoleCode, enabled = true) {
  const { user, isAuthenticated } = useAuth();
  const isTenantAdmin = user?.role === 'TENANT_ADMIN';

  return useQuery({
    queryKey: userKeys.list(user?.tenantId, role),
    queryFn: () => usersApi.list(role),
    enabled: isAuthenticated && isTenantAdmin && enabled,
  });
}

export function useCreateTenantUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTenantUserRequest) => usersApi.create(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

export function useUpdateMembershipStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: MembershipStatus }) =>
      usersApi.updateStatus(userId, { status }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}
