import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { reportService } from '@/services/report.service';
import type { DateRangePreset } from '@/lib/dateRange';

export function useLearningAnalytics(preset: DateRangePreset) {
  return useQuery({
    queryKey: ['reports', 'learning', preset],
    queryFn: () => reportService.getLearningAnalytics(preset),
    placeholderData: keepPreviousData,
  });
}
