'use client';

import { CalendarBlank, ChatsCircle, ThumbsUp, Timer } from '@phosphor-icons/react';
import {
  Bar, BarChart, CartesianGrid, LabelList, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { ChartWrapper } from '@/components/charts/ChartWrapper';
import { Card } from '@/components/ui/Card';
import { formatNumber } from '@/lib/utils';
import type { AiAnalytics } from '@/types/report.types';

const PANEL = 'min-w-0 !rounded-2xl !border-primary-100 shadow-[0_1px_3px_rgba(124,58,237,0.04)] [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:leading-7';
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
  const hasStats = hasCharts || [data.totalQuestions, data.questionsToday, data.avgResponseTimeSec, data.satisfactionRate].some(Boolean);
  const chartStyle = hasCharts ? PANEL : `${PANEL} [&>div>div.relative]:min-h-0`;
  const emptyStyle = `grid place-items-center text-center text-sm leading-[22px] text-neutral-500 ${hasCharts ? 'h-56' : 'py-8'}`;
  const metrics = [
    { label: 'Tổng lượt hỏi AI', value: formatNumber(data.totalQuestions), icon: ChatsCircle },
    { label: 'Lượt hỏi hôm nay', value: formatNumber(data.questionsToday), icon: CalendarBlank },
    { label: 'Thời gian phản hồi TB', value: data.avgResponseTimeSec.toFixed(1).replace('.', ','), unit: 'giây', icon: Timer },
    { label: 'Tỷ lệ hài lòng', value: `${formatNumber(data.satisfactionRate)}%`, icon: ThumbsUp },
  ];

  return (
    <div className="grid min-w-0 grid-cols-2 gap-6 xl:grid-cols-12">
      {hasStats && metrics.map(({ label, value, unit, icon: Icon }) => (
        <Card key={label} padding="lg" className="min-w-0 border-primary-100 border-l-4 border-l-primary-600 shadow-[0_1px_3px_rgba(124,58,237,0.04)] xl:col-span-3">
          <p className="text-sm font-medium leading-[22px] text-neutral-700">{label}</p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="min-w-0 text-4xl font-bold leading-[44px] tracking-[-0.02em] text-neutral-900 tabular-nums [overflow-wrap:anywhere]">
              {value}
              {unit && <span className="ml-2 text-sm font-medium leading-[22px] tracking-normal text-neutral-500"> {unit}</span>}
            </p>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-primary-600">
              <Icon size={20} weight="bold" aria-hidden="true" />
            </span>
          </div>
        </Card>
      ))}

      <ChartWrapper title="Số câu hỏi AI theo ngày" className={`${chartStyle} col-span-full xl:col-span-7`}>
        {days.length === 0 ? (
          <p className={emptyStyle}>Chưa có câu hỏi AI trong khoảng thời gian này.</p>
        ) : (
          <ResponsiveContainer width="100%" height={224}>
            <LineChart data={days} margin={{ top: 12, right: 24, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="#EDE9FE" strokeDasharray="4 4" />
              <XAxis {...AXIS} dataKey="date" interval="preserveStartEnd" tickFormatter={chartDate} minTickGap={20} />
              <YAxis {...AXIS} width={52} allowDecimals={false} tickFormatter={formatNumber} />
              <Tooltip {...TOOLTIP} labelFormatter={chartDate} cursor={{ stroke: '#C084FC', strokeDasharray: '4 4' }} />
              <Line dataKey="count" name="Số câu hỏi" type="monotone" stroke="#7C3AED" strokeWidth={3}
                dot={days.length <= 7 ? { r: 4, strokeWidth: 2, fill: '#FFFFFF' } : false}
                activeDot={{ r: 6, strokeWidth: 3 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </ChartWrapper>

      <ChartWrapper title="Top bài học có nhiều câu hỏi nhất" className={`${chartStyle} col-span-full xl:col-span-5`}>
        {lessons.length === 0 ? (
          <p className={emptyStyle}>Chưa có dữ liệu câu hỏi theo bài học.</p>
        ) : (
          <ResponsiveContainer width="100%" height={224}>
            <BarChart layout="vertical" data={lessons} margin={{ top: 0, right: 52, bottom: 0, left: 0 }}>
              <XAxis type="number" hide />
              <YAxis {...AXIS} type="category" dataKey="lessonTitle" width={180} interval={0}
                tick={({ y, payload }) => (
                  <foreignObject x={0} y={y - 12} width={168} height={24}>
                    <p className="truncate text-sm leading-[22px] text-neutral-700" title={payload.value}>{payload.value || '—'}</p>
                  </foreignObject>
                )} />
              <Tooltip {...TOOLTIP} cursor={{ fill: '#F5F3FF' }} />
              <Bar dataKey="count" name="Số câu hỏi" fill="#8B5CF6" radius={6} barSize={12} isAnimationActive={false}>
                <LabelList dataKey="count" position="right" offset={8} fill="#6B21A8" fontSize={12} fontWeight={500}
                  formatter={(value: number) => formatNumber(value)} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartWrapper>
    </div>
  );
}
