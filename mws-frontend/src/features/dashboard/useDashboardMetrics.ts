import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/api/dashboardApi';
import { useAuth } from '@/hooks/useAuth';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  metrics: (tenantId: string | undefined, role: string | undefined) =>
    ['dashboard', 'metrics', tenantId ?? 'anonymous', role ?? 'none'] as const,
};

export function useDashboardMetrics() {
  const { user, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: dashboardKeys.metrics(user?.tenantId, user?.role),
    queryFn: () => dashboardApi.getMetrics(),
    enabled: isAuthenticated,
  });
}
