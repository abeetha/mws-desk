import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ticketsApi } from '@/api/ticketsApi';
import { dashboardKeys } from '@/features/dashboard/useDashboardMetrics';
import { useAuth } from '@/hooks/useAuth';
import type {
  AssignTicketRequest,
  CreateTicketRequest,
  TicketListQueryParams,
  UpdateTicketPriorityRequest,
  UpdateTicketStatusRequest,
} from '@/types/api';

export const ticketKeys = {
  all: ['tickets'] as const,
  list: (tenantId: string | undefined, params: TicketListQueryParams) =>
    ['tickets', 'list', tenantId ?? 'anonymous', params] as const,
  detail: (tenantId: string | undefined, id: string | undefined) =>
    ['tickets', 'detail', tenantId ?? 'anonymous', id ?? 'none'] as const,
  activities: (tenantId: string | undefined, id: string | undefined) =>
    ['tickets', 'activities', tenantId ?? 'anonymous', id ?? 'none'] as const,
};

export function useTicketsList(params: TicketListQueryParams) {
  const { user, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: ticketKeys.list(user?.tenantId, params),
    queryFn: () => ticketsApi.list(params),
    enabled: isAuthenticated,
  });
}

export function useTicketDetail(ticketId: string | undefined) {
  const { user, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: ticketKeys.detail(user?.tenantId, ticketId),
    queryFn: () => ticketsApi.getById(ticketId!),
    enabled: isAuthenticated && Boolean(ticketId),
  });
}

export function useCreateTicket() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTicketRequest) => ticketsApi.create(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]);
    },
  });
}

export function useAssignTicket(ticketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AssignTicketRequest) => ticketsApi.assign(ticketId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]);
    },
  });
}

export function useUpdateTicketStatus(ticketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateTicketStatusRequest) => ticketsApi.updateStatus(ticketId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]);
    },
  });
}

export function useUpdateTicketPriority(ticketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateTicketPriorityRequest) =>
      ticketsApi.updatePriority(ticketId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]);
    },
  });
}
