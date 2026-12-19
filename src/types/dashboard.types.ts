export interface KpiStat {
  key: string;
  label: string;
  value: string;
  deltaPercent: number;
  deltaLabel: string;
  isPositive: boolean;
  type: 'revenue' | 'students' | 'ai_questions' | 'videos';
  errorCount?: number;
  statusText?: string;
  linkHref?: string;
}

export interface RevenuePoint {
  date: string;       // "01/09", "05/09", ...
  revenue: number;    // VND
}

export type DashboardStageState = 'done' | 'running' | 'error' | 'pending' | 'unknown';

export interface PipelineItem {
  id: string;
  lessonName: string;
  fileName: string;
  progressPercent: number | null;
  hasStepDetails?: boolean;
  stageName: string;
  status: 'processing' | 'completed' | 'error';
  stages: {
    upload: DashboardStageState | boolean;
    transcode?: DashboardStageState;
    stt: DashboardStageState;
    vector: DashboardStageState;
  };
}

export type DashboardTimeRange = 'day' | 'week' | 'month';

export interface BackendKpiCard {
  value?: number | null;
  previous_value?: number | null;
  change_percent?: number | null;
  trend?: string | null;
}

export interface BackendChartPoint {
  date?: string | null;
  value?: number | null;
}

export interface BackendDashboardResponse {
  revenue?: BackendKpiCard | null;
  students?: BackendKpiCard | null;
  ai_questions?: BackendKpiCard | null;
  video_pipeline?: BackendKpiCard | null;
  revenue_chart?: BackendChartPoint[] | null;
}

export interface DashboardSummary {
  kpis: KpiStat[];
  revenueTrend: {
    data: RevenuePoint[];
    averagePerDay: number;
  };
}
