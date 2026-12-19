'use client';

import { CalendarBlank, ChatsCircle, ThumbsUp, Timer } from '@phosphor-icons/react';
import {
  Bar, BarChart, CartesianGrid,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { ChartWrapper } from '@/components/charts/ChartWrapper';
import { MetricCard } from '@/components/charts/MetricCard';
import { formatNumber } from '@/lib/utils';
import type { AiAnalytics } from '@/types/report.types';

const PANEL = 'min-w-0 rounded-xl border-neutral-200';
const AXIS = {
  tick: { fill: '#737373', fontSize: 12, letterSpacing: '0.01em' },
  tickLine: false,
  axisLine: false,
  tickMargin: 8,
};
const TOOLTIP = {
  contentStyle: {
    maxWidth: 256, borderRadius: 8, borderColor: '#E9D5FF', padding: 12,
    fontSize: 12, fontWeight: 500, lineHeight: '18px', letterSpacing: '0.02em',
    overflowWrap: 'anywhere' as const,
  },
  itemStyle: { color: '#6B21A8', padding: 0 },
  formatter: (value: number) => formatNumber(value),
};

function chartDate(date: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  return match ? `${match[3]}/${match[2]}` : date;
}

export function AiAnalyticsView({ data }: { data: AiAnalytics }) {
  const days = [...data.dailyChart].sort((a, b) => a.date.localeCompare(b.date));
  const lessons = [...data.byLessonChart].sort((a, b) => b.count - a.count).slice(0, 5);
  const hasCharts = days.length > 0 || lessons.length > 0;
  const chartStyle = hasCharts ? PANEL : `${PANEL} [&>div>div.relative]:min-h-0`;
  const emptyStyle = `grid place-items-center text-center text-sm leading-[22px] text-neutral-500 ${hasCharts ? 'h-56' : 'py-8'}`;
  const metrics = [
    { label: 'Tổng lượt hỏi AI', value: formatNumber(data.totalQuestions), icon: ChatsCircle, tone: 'purple' },
    { label: 'Lượt hỏi hôm nay', value: formatNumber(data.questionsToday), icon: CalendarBlank, tone: 'blue' },
    { label: 'Thời gian phản hồi TB', value: data.avgResponseTimeSec.toFixed(1).replace('.', ','), unit: 'giây', icon: Timer, tone: 'purple' },
    { label: 'Tỷ lệ hài lòng', value: `${formatNumber(data.satisfactionRate)}%`, icon: ThumbsUp, tone: 'green' },
  ] as const;

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-12">
      <div className="col-span-full grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
      </div>

      <ChartWrapper title="Số câu hỏi AI theo ngày" className={`${chartStyle} col-span-full xl:col-span-8`}>
        {days.length === 0 ? (
          <p className={emptyStyle}>Chưa có câu hỏi AI trong khoảng thời gian này.</p>
        ) : (
          <ResponsiveContainer width="100%" height={248} className="overflow-clip">
            <BarChart data={days} margin={{ top: 12, right: 24, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="#EDE9FE" strokeDasharray="4 4" />
              <XAxis {...AXIS} dataKey="date" interval="preserveStartEnd" tickFormatter={chartDate} minTickGap={20} />
              <YAxis {...AXIS} width={40} allowDecimals={false} tickFormatter={formatNumber} />
              <Tooltip {...TOOLTIP} labelFormatter={chartDate} cursor={{ fill: '#F5F3FF' }} />
              <Bar dataKey="count" name="Số câu hỏi" fill="#8B5CF6" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartWrapper>

      <ChartWrapper title="Bài học có nhiều câu hỏi nhất" className={`${chartStyle} col-span-full xl:col-span-4`}>
        {lessons.length === 0 ? (
          <p className={emptyStyle}>Chưa có dữ liệu câu hỏi theo bài học.</p>
        ) : (
          <ol className="space-y-3">
            {lessons.map(({ lessonTitle, count }, index) => (
              <li key={index}>
                <div className="mb-1 flex items-start justify-between gap-3 text-sm leading-[22px]">
                  <span className="line-clamp-2 break-words" title={lessonTitle}>{lessonTitle || '—'}</span>
                  <strong className="font-semibold tabular-nums">{formatNumber(count)}</strong>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-neutral-100" aria-hidden="true">
                  <div className="h-full rounded-full bg-primary-600" style={{ width: `${lessons[0].count ? count / lessons[0].count * 100 : 0}%` }} />
                </div>
              </li>
            ))}
          </ol>
        )}
      </ChartWrapper>
    </div>
  );
}
