import { format, subDays } from 'date-fns';

export type DateRangePreset = '7d' | '30d' | '90d' | 'all';

export interface DateRangeParams {
  dateFrom?: string;
  dateTo?: string;
}

const PRESET_DAYS: Record<Exclude<DateRangePreset, 'all'>, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

export function resolveDateRange(preset: DateRangePreset, now: Date = new Date()): DateRangeParams {
  if (preset === 'all') return {};
  return {
    dateFrom: format(subDays(now, PRESET_DAYS[preset] - 1), 'yyyy-MM-dd'),
    dateTo: format(now, 'yyyy-MM-dd'),
  };
}
