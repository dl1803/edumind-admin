import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { dashboardService } from '@/services/dashboard.service';
import type { DashboardSummary, PipelineItem } from '@/types/dashboard.types';
import AdminDashboardPage from '../page';

jest.mock('@/services/dashboard.service', () => ({
  dashboardService: { getSummary: jest.fn(), getPipelineItems: jest.fn() },
}));

const summary = jest.mocked(dashboardService.getSummary);
const pipeline = jest.mocked(dashboardService.getPipelineItems);
const { mapPipelineItem } = jest.requireActual<typeof import('@/services/dashboard.service')>('@/services/dashboard.service');
const video: PipelineItem = {
  id: 'video-1', lessonName: 'Bài giảng mẫu', fileName: '', progressPercent: 42,
  status: 'processing', stageName: 'Đang tạo phụ đề',
  stages: { upload: 'done', transcode: 'done', stt: 'running', vector: 'pending' },
};

function stats(value: string): DashboardSummary {
  return {
    kpis: [{
      type: 'students', key: 'students', label: 'Học viên', value,
      deltaPercent: 0, deltaLabel: 'so với kỳ trước', isPositive: true,
    }],
    revenueTrend: { data: [], averagePerDay: 0 },
  };
}

function renderDashboard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60_000 } } });
  render(
    <QueryClientProvider client={client}>
      <AdminDashboardPage />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  summary.mockReset().mockImplementation(async (range) =>
    stats({ month: '310', week: '75', day: '12' }[range])
  );
  pipeline.mockReset().mockResolvedValue([video]);
});

it('chỉ tải lại thống kê khi chuyển từ Tháng sang Tuần và Ngày', async () => {
  renderDashboard();
  expect(screen.getByRole('heading', { level: 1, name: 'Tổng quan' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Tháng', pressed: true })).toBeVisible();
  expect(await screen.findByText('310')).toBeVisible();
  expect(await screen.findByRole('heading', { name: /Doanh thu/i })).toBeVisible();
  expect(await screen.findByText(video.lessonName)).toBeVisible();
  for (const [name, value] of [['Tuần', '75'], ['Ngày', '12'], ['Tháng', '310']]) {
    fireEvent.click(screen.getByRole('button', { name }));
    expect(screen.getByText(video.lessonName)).toBeVisible();
    expect(await screen.findByText(value)).toBeVisible();
    expect(screen.getByRole('button', { name, pressed: true })).toBeVisible();
  }
  expect(summary.mock.calls).toEqual([['month'], ['week'], ['day']]);
  expect(pipeline).toHaveBeenCalledTimes(1);
});

it('giữ KPI khi tải video lỗi và chỉ thử lại truy vấn video', async () => {
  pipeline.mockRejectedValueOnce(new Error('pipeline'));
  renderDashboard();
  expect(await screen.findByText('310')).toBeVisible();
  const retry = await screen.findByRole('button', { name: /Thử lại/i });
  fireEvent.click(retry);
  expect(await screen.findByText(video.lessonName)).toBeVisible();
  expect(screen.getByText('310')).toBeVisible();
  expect(summary).toHaveBeenCalledTimes(1);
  expect(pipeline).toHaveBeenCalledTimes(2);
});

it('giữ tiến trình video khi thống kê lỗi và chỉ thử lại kỳ đang chọn', async () => {
  renderDashboard();
  expect(await screen.findByText('310')).toBeVisible();
  summary.mockRejectedValueOnce(new Error('summary'));
  fireEvent.click(screen.getByRole('button', { name: 'Tuần' }));
  const retry = await screen.findByRole('button', { name: /Thử lại/i });
  expect(screen.getByText(video.lessonName)).toBeVisible();
  fireEvent.click(retry);
  expect(await screen.findByText('75')).toBeVisible();
  expect(summary.mock.calls).toEqual([['month'], ['week'], ['week']]);
  expect(pipeline).toHaveBeenCalledTimes(1);
});

it('hiển thị hai nút thử lại độc lập khi cả hai truy vấn lỗi', async () => {
  summary.mockRejectedValueOnce(new Error('summary'));
  pipeline.mockRejectedValueOnce(new Error('pipeline'));
  renderDashboard();
  await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(2));
  const videoAlert = within(screen.getByRole('region', { name: 'Tiến trình Video AI' })).getByRole('alert');
  fireEvent.click(within(videoAlert).getByRole('button', { name: /Thử lại/i }));
  expect(await screen.findByText(video.lessonName)).toBeVisible();
  expect(summary).toHaveBeenCalledTimes(1);
  fireEvent.click(within(screen.getByRole('alert')).getByRole('button', { name: /Thử lại/i }));
  expect(await screen.findByText('310')).toBeVisible();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(summary).toHaveBeenCalledTimes(2);
  expect(pipeline).toHaveBeenCalledTimes(2);
});

it('hiển thị thống kê khi video còn tải, rồi hiển thị trạng thái rỗng', async () => {
  let resolvePipeline!: (items: PipelineItem[]) => void;
  pipeline.mockReturnValueOnce(new Promise<PipelineItem[]>((resolve) => { resolvePipeline = resolve; }));
  renderDashboard();
  expect(await screen.findByText('310')).toBeVisible();
  expect(await screen.findByText(/Chưa có dữ liệu doanh thu/i)).toBeVisible();
  expect(screen.getByRole('status', { name: 'Đang tải tiến trình video' })).toHaveAttribute('aria-busy', 'true');
  expect(screen.queryByText(/Chưa có video/i)).not.toBeInTheDocument();
  await act(async () => resolvePipeline([]));
  expect(await screen.findByText(/Chưa có video/i)).toBeVisible();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('hiển thị đúng bốn bước theo thứ tự backend và giữ liên kết kho video khi lỗi', async () => {
  pipeline.mockResolvedValueOnce([
    { ...video, stages: { upload: 'done', transcode: 'running', stt: 'pending', vector: 'pending' }, stageName: 'Xử lý video' },
    {
      ...video, id: 'video-2', lessonName: 'Đồng bộ bài học', status: 'error', stageName: 'Đồng bộ AI',
      stages: { upload: 'done', transcode: 'done', stt: 'done', vector: 'error' },
    },
  ]);
  renderDashboard();
  const widget = within(screen.getByRole('region', { name: 'Tiến trình Video AI' }));
  expect(await widget.findByRole('link', { name: 'Kho video' })).toHaveAttribute('href', '/videos');
  expect(widget.getByRole('link', { name: 'Thử lại' })).toHaveAttribute('href', '/videos');
  const rows = widget.getAllByRole('list').filter(list => list.tagName === 'OL');
  expect(rows).toHaveLength(2);
  expect(within(rows[0]).getAllByRole('listitem').map(node => node.textContent)).toEqual([
    'Tải lên, Đã xong', 'Xử lý video, Đang xử lý', 'Tạo phụ đề, Chưa hoàn tất', 'Đồng bộ AI, Chưa hoàn tất',
  ]);
  expect(within(rows[1]).getAllByRole('listitem')).toHaveLength(4);
  expect(rows[1]).toHaveTextContent('Tạo phụ đề, Đã xong');
  expect(rows[1]).toHaveTextContent('Đồng bộ AI, Có lỗi');
  expect(widget.queryByText('0%')).not.toBeInTheDocument();
  expect(widget.queryByRole('table')).not.toBeInTheDocument();
});

it.each([
  ['pending', 'Chưa hoàn tất', 25],
  ['processing', 'Đang xử lý', 38],
  ['completed', 'Đã xong', 50],
  ['failed', 'Có lỗi', 25],
] as const)('ánh xạ transcode %s theo tên bước và giữ cách tính phần trăm', async (status, description, percent) => {
  const metadata = { startedAt: null, completedAt: null, errorMessage: null };
  const item = mapPipelineItem({
    ...metadata, videoId: 'vid', lessonId: 'lesson', lessonTitle: 'Bài thực hành',
    overallStatus: status === 'failed' ? 'failed' : 'processing',
    steps: [
      { ...metadata, step: 'transcode', status, progress: 50 },
      { ...metadata, step: 'upload', status: 'completed', progress: 100 },
      { ...metadata, step: 'transcribe', status: 'pending', progress: null },
      { ...metadata, step: 'index', status: 'pending', progress: null },
    ],
  });
  expect(item.progressPercent).toBe(percent);
  pipeline.mockResolvedValueOnce([item]);
  renderDashboard();
  const widget = within(screen.getByRole('region', { name: 'Tiến trình Video AI' }));
  await widget.findByText('Bài thực hành');
  const steps = widget.getByRole('list', { name: 'Các bước xử lý video' });
  expect(within(steps).getAllByRole('listitem')[1]).toHaveTextContent(`Xử lý video, ${description}`);
});

it('chỉ hiện bước lỗi và nút thử lại khi backend trả duy nhất bước chuyển mã', async () => {
  const item = mapPipelineItem({
    videoId: 'vid', lessonId: 'lesson', lessonTitle: 'Chuyển mã thất bại', overallStatus: 'failed',
    startedAt: null, completedAt: null, errorMessage: null,
    steps: [{
      step: 'transcode', status: 'failed', progress: null, errorMessage: null, startedAt: null, completedAt: null,
    }],
  });
  pipeline.mockResolvedValueOnce([item]);
  renderDashboard();
  const widget = within(screen.getByRole('region', { name: 'Tiến trình Video AI' }));
  expect(await widget.findByText('Xử lý video')).toBeVisible();
  expect(widget.getByRole('link', { name: 'Thử lại' })).toHaveAttribute('href', '/videos');
  expect(widget.queryByRole('list', { name: 'Các bước xử lý video' })).not.toBeInTheDocument();
  expect(widget.queryByText(/Tải lên|Tạo phụ đề|Đồng bộ AI/)).not.toBeInTheDocument();
});

it.each(['Đang xử lý', 'Đang tải lên', 'Đang chờ xử lý'])('giữ trạng thái "%s" khi thiếu dữ liệu từng bước', async (stageName) => {
  pipeline.mockResolvedValueOnce([
    { ...video, id: 'clip/4', stageName, hasStepDetails: false, progressPercent: null },
  ]);
  renderDashboard();
  const widget = within(screen.getByRole('region', { name: 'Tiến trình Video AI' }));
  expect(await widget.findByText('Không có dữ liệu từng bước.')).toBeVisible();
  expect(widget.getByText(stageName)).toBeVisible();
  expect(widget.getAllByRole('listitem')).toHaveLength(1);
  expect(widget.queryByRole('list', { name: 'Các bước xử lý video' })).not.toBeInTheDocument();
  expect(widget.queryByText(/chờ cập nhật/i)).not.toBeInTheDocument();
  expect(widget.queryByText(/%/)).not.toBeInTheDocument();
  expect(widget.getByRole('link', { name: /Kiểm tra video/ })).toHaveAttribute('href', '/videos/pipeline?videoId=clip%2F4');
  expect(pipeline).toHaveBeenCalledTimes(1);
});

it('giữ kết quả và thao tác thử lại khi video đã kết thúc nhưng thiếu chi tiết', async () => {
  pipeline.mockResolvedValueOnce([
    { ...video, status: 'completed', stageName: 'Hoàn tất', hasStepDetails: false, progressPercent: 100 },
    { ...video, id: 'video-2', status: 'error', stageName: 'Xử lý thất bại', hasStepDetails: false, progressPercent: null },
  ]);
  renderDashboard();
  const widget = within(screen.getByRole('region', { name: 'Tiến trình Video AI' }));
  expect(await widget.findByText('Hoàn tất')).toBeVisible();
  expect(widget.getByText('100%')).toBeVisible();
  expect(widget.getByText('Xử lý thất bại')).toBeVisible();
  expect(widget.getByRole('link', { name: 'Thử lại' })).toHaveAttribute('href', '/videos');
  expect(widget.getAllByRole('listitem')).toHaveLength(2);
});

it('giữ video trong khi chờ thống kê và phân biệt KPI bằng 0 với KPI bị thiếu', async () => {
  let resolveSummary!: (result: DashboardSummary) => void;
  summary.mockReturnValueOnce(new Promise<DashboardSummary>((resolve) => { resolveSummary = resolve; }));
  renderDashboard();
  expect(await screen.findByText(video.lessonName)).toBeVisible();
  expect(screen.getByRole('status', { name: 'Đang tải thống kê' })).toHaveAttribute('aria-busy', 'true');
  expect(screen.queryByRole('region', { name: 'KPI Thống kê' })).not.toBeInTheDocument();
  await act(async () => resolveSummary(stats('0')));
  const kpis = within(await screen.findByRole('region', { name: 'KPI Thống kê' }));
  expect(kpis.getByText('0')).toBeVisible();
  expect(kpis.queryByText('Doanh thu')).not.toBeInTheDocument();
  expect(screen.getByText(video.lessonName)).toBeVisible();
});
