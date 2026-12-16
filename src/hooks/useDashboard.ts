import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { dashboardService } from '@/services/dashboard.service';
import type { DashboardTimeRange } from '@/types/dashboard.types';

export function useDashboardSummary(range: DashboardTimeRange) {
  return useQuery({
    queryKey: ['admin-dashboard', 'summary', range],
    queryFn: () => dashboardService.getSummary(range),
    placeholderData: keepPreviousData,
  });
}

export function useDashboardPipeline() {
  return useQuery({
    queryKey: ['admin-dashboard', 'pipeline'],
    queryFn: () => dashboardService.getPipelineItems(),
  });
}
