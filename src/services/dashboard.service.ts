import { apiClient } from './api-client';
import { mockDashboardData } from './mock/dashboard.mock';
import { unwrapBody } from '@/lib/unwrap';
import { PIPELINE_STEP_LABELS, PIPELINE_STEP_ORDER } from '@/lib/pipeline';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { mapPipelineResponse } from './video.service';
import type { BackendPipelineStatus, PipelineStepName, VideoPipeline } from '@/types/video.types';
import type {
  BackendDashboardResponse,
  BackendKpiCard,
  DashboardOverviewData,
  DashboardSummary,
  DashboardTimeRange,
  KpiStat,
  PipelineItem,
} from '@/types/dashboard.types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== 'false';

const PIPELINE_WIDGET_SIZE = 4;

export function isDashboardMockEnabled(): boolean {
  return process.env.NEXT_PUBLIC_USE_MOCK === 'true';
}

function toNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function mapKpi(
  raw: BackendKpiCard | null | undefined,
  base: Pick<KpiStat, 'key' | 'label' | 'type' | 'linkHref'>,
  format: (value: number) => string
): KpiStat | null {
  if (!raw || typeof raw !== 'object') return null;
  return {
    ...base,
    value: format(toNumber(raw.value)),
    deltaPercent: Math.round(Math.abs(toNumber(raw.change_percent)) * 10) / 10,
    deltaLabel: 'so với kỳ trước',
    isPositive: raw.trend !== 'down',
  };
}

function formatChartDate(value: string | null | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? '');
  return match ? `${match[3]}/${match[2]}` : value ?? '';
}

export function mapDashboardSummary(raw: BackendDashboardResponse | null | undefined): DashboardSummary {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Phản hồi tổng quan dashboard không đúng định dạng hợp đồng.');
  }
  const pipelineCard = mapKpi(
    raw.video_pipeline,
    { key: 'videos', label: 'Video pipeline', type: 'videos', linkHref: '/videos' },
    (value) => String(value)
  );
  const kpis = [
    mapKpi(raw.revenue, { key: 'revenue', label: 'Doanh thu', type: 'revenue', linkHref: '/revenue' }, formatCurrency),
    mapKpi(raw.students, { key: 'students', label: 'Học viên', type: 'students', linkHref: '/students' }, formatNumber),
    mapKpi(raw.ai_questions, { key: 'ai_questions', label: 'Câu hỏi AI', type: 'ai_questions' }, formatNumber),
    pipelineCard && { ...pipelineCard, statusText: 'Xem tiến trình xử lý' },
  ].filter((item): item is KpiStat => item !== null);
  if (kpis.length === 0) {
    throw new Error('Phản hồi tổng quan dashboard không có chỉ số KPI nào.');
  }
  const data = (Array.isArray(raw.revenue_chart) ? raw.revenue_chart : []).map((point) => ({
    date: formatChartDate(point?.date),
    revenue: toNumber(point?.value),
  }));
  const total = data.reduce((sum, point) => sum + point.revenue, 0);
  return {
    kpis,
    revenueTrend: {
      data,
      averagePerDay: data.length ? Math.round(total / data.length) : 0,
    },
  };
}

export function mapPipelineItem(pipeline: VideoPipeline): PipelineItem {
  const statusOf = (name: PipelineStepName) =>
    pipeline.steps.find((step) => step.step === name)?.status ?? 'pending';
  const progressSum = PIPELINE_STEP_ORDER.reduce((sum, name) => {
    const step = pipeline.steps.find((item) => item.step === name);
    if (!step) return sum;
    if (step.status === 'completed') return sum + 100;
    if (step.status === 'processing' && typeof step.progress === 'number') {
      return sum + Math.min(100, Math.max(0, step.progress));
    }
    return sum;
  }, 0);
  const activeStep =
    pipeline.steps.find((step) => step.status === 'failed') ??
    pipeline.steps.find((step) => step.status === 'processing');
  const transcribe = statusOf('transcribe');
  const index = statusOf('index');
  return {
    id: pipeline.videoId,
    lessonName: pipeline.lessonTitle,
    fileName: '',
    progressPercent: Math.round(progressSum / PIPELINE_STEP_ORDER.length),
    stageName:
      pipeline.overallStatus === 'completed'
        ? 'Hoàn tất'
        : activeStep
        ? PIPELINE_STEP_LABELS[activeStep.step]
        : 'Đang chờ xử lý',
    status:
      pipeline.overallStatus === 'completed'
        ? 'completed'
        : pipeline.overallStatus === 'failed'
        ? 'error'
        : 'processing',
    stages: {
      upload: statusOf('upload') === 'completed',
      stt:
        transcribe === 'completed'
          ? 'done'
          : transcribe === 'processing'
          ? 'running'
          : transcribe === 'failed'
          ? 'error'
          : 'pending',
      vector: index === 'completed' ? 'done' : index === 'processing' ? 'running' : 'pending',
    },
  };
}

export const dashboardService = {
  /**
   * Lấy dữ liệu tổng quan Dashboard (Có độ trễ 800ms để kiểm tra Skeleton)
   */
  async getOverview(): Promise<DashboardOverviewData> {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 800));
      return mockDashboardData;
    }

    const response = await apiClient.get<DashboardOverviewData>('/api/admin/dashboard/overview');
    return response.data;
  },

  async getSummary(range: DashboardTimeRange): Promise<DashboardSummary> {
    if (isDashboardMockEnabled()) {
      await new Promise((resolve) => setTimeout(resolve, 800));
      return {
        kpis: mockDashboardData.kpis,
        revenueTrend: {
          data: mockDashboardData.revenueTrend.data,
          averagePerDay: mockDashboardData.revenueTrend.averagePerDay,
        },
      };
    }
    const response = await apiClient.get<unknown>('/admin/dashboard', {
      params: { time_range: range },
    });
    return mapDashboardSummary(unwrapBody<BackendDashboardResponse>(response.data, 'revenue'));
  },

  async getPipelineItems(): Promise<PipelineItem[]> {
    if (isDashboardMockEnabled()) {
      return mockDashboardData.pipelineVideos;
    }
    const response = await apiClient.get<BackendPipelineStatus[] | { data?: BackendPipelineStatus[] } | null>('/admin/pipeline', {
      params: { page: 1, page_size: PIPELINE_WIDGET_SIZE },
    });
    const body = response.data;
    const rawItems = Array.isArray(body)
      ? body
      : body && Array.isArray(body.data)
      ? body.data
      : [];
    return rawItems.map((item) => mapPipelineItem(mapPipelineResponse(item)));
  },
};
