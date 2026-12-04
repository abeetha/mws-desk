import { httpClient } from '@/api/httpClient';
import type { DashboardMetricsResponse } from '@/types/api';

export const dashboardApi = {
  async getMetrics(): Promise<DashboardMetricsResponse> {
    const { data } = await httpClient.get<DashboardMetricsResponse>('/dashboard/metrics');
    return data;
  },
};
