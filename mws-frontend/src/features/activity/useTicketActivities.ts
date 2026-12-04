import { useQuery } from '@tanstack/react-query';
import { ticketsApi } from '@/api/ticketsApi';
import { ticketKeys } from '@/features/tickets/useTickets';
import { useAuth } from '@/hooks/useAuth';

export function useTicketActivities(ticketId: string | undefined) {
  const { user, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: ticketKeys.activities(user?.tenantId, ticketId),
    queryFn: () => ticketsApi.listActivities(ticketId!),
    enabled: isAuthenticated && Boolean(ticketId),
  });
}
