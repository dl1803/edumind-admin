'use client';

import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  LabelList,
  Tooltip,
} from 'recharts';
import { ChartWrapper } from '@/components/charts/ChartWrapper';
import { RevenuePoint } from '@/types/dashboard.types';
import { formatCurrency, formatNumber } from '@/lib/utils';

type RevenueLineChartProps = {
  data: RevenuePoint[];
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  emptyMessage?: string;
} & (
  | { variant?: 'dashboard'; averagePerDay: number }
  | { variant: 'revenue'; averagePerDay?: never }
);

export function RevenueLineChart({
  data,
  title,
  subtitle,
  variant = 'dashboard',
  averagePerDay,
  actions,
  emptyMessage = 'Chưa có dữ liệu doanh thu trong khoảng thời gian này.',
}: RevenueLineChartProps) {
  const isRevenue = variant === 'revenue';
  const singlePoint = isRevenue && data.length === 1;
  const axisStyle = isRevenue
    ? { stroke: '#737373', fontSize: 12, fontFamily: 'var(--font-jetbrains-mono), monospace', letterSpacing: '0.01em' }
    : { stroke: '#525252', fontSize: 12, fontFamily: 'var(--font-inter), sans-serif' };
  const maxRevenue = data.reduce((max, point) => Math.max(max, Number(point.revenue) || 0), 0);
  const isAllZero = maxRevenue === 0;
  const useMillions = maxRevenue >= 1_000_000 || isAllZero;
  const formatYAxisTick = (val: number) =>
    useMillions
      ? formatNumber(Number((val / 1_000_000).toFixed(2)))
      : formatNumber(val);
  const axisLineStroke = isRevenue ? '#D8B4FE' : '#D4D4D4';
  const showMarkers = data.length <= 31;
  const gradientId = isRevenue ? 'dailyRevenueGrad' : 'chartRevenueGrad';

  // Custom Tooltip Recharts hiển thị tiếng Việt và định dạng VND
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      if (isRevenue) {
        return (
          <div className="rounded-lg bg-primary-900 px-3 py-2 text-white shadow-lg">
            <p className="text-xs font-medium leading-[18px] tracking-[0.02em]">Ngày {label}</p>
            <p className="mt-1 font-mono text-sm font-medium leading-[22px] tabular-nums">
              {formatCurrency(payload[0].value)}
            </p>
          </div>
        );
      }
      return (
        <div className="rounded-lg bg-neutral-900 px-3 py-2 text-xs leading-[18px] text-white shadow-lg">
          <p className="text-neutral-200">Ngày {label}</p>
          <p className="mt-1 text-sm font-semibold tabular-nums">{formatCurrency(payload[0].value)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <ChartWrapper
      stretch={!isRevenue}
      title={title}
      subtitle={subtitle}
      actions={isRevenue && data.length > 1 ? (
        <div className="flex items-center gap-2 text-xs leading-[18px] tracking-[0.01em] text-neutral-600">
          <span aria-hidden="true" className="flex h-0.5 w-6 items-center justify-center bg-primary-700">
            <span className="h-2 w-2 rounded-full border-2 border-primary-700 bg-white" />
          </span>
          {useMillions ? 'Triệu đồng' : 'Đồng'}
        </div>
      ) : actions}
      className={isRevenue ? `!rounded-2xl !border-primary-100 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:leading-7 ${singlePoint ? '[&>div>div.relative]:min-h-0' : ''}` : '!border-neutral-200 !p-4 sm:!p-5 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:leading-[26px] [&_h3+p]:leading-[18px] [&_h3+p]:text-neutral-600'}
      footer={averagePerDay !== undefined && (
        <div className="flex flex-wrap items-center gap-2 text-xs leading-[18px] text-neutral-600">
          <span className="w-3 h-1 bg-primary-700 rounded-sm" />
          <span>
            Doanh thu trung bình/ngày:{' '}
            <strong className="text-neutral-900 tabular-nums">{formatCurrency(averagePerDay)}</strong>
          </span>
        </div>
      )}
    >
      {!isRevenue && (
        <div className="mb-4 flex items-center gap-2 text-xs leading-[18px] text-neutral-700">
          <span aria-hidden="true" className="size-2 rounded-full bg-primary-700" />
          Doanh thu ({useMillions ? 'triệu đồng' : 'đồng'})
        </div>
      )}
      {data.length === 0 ? (
        <p className="flex h-52 flex-1 items-center justify-center text-xs leading-[18px] tracking-[0.01em] text-neutral-500">
          {emptyMessage}
        </p>
      ) : (
        <div className={singlePoint ? 'h-24 w-full' : isRevenue ? 'h-52 w-full' : 'relative min-h-56 w-full flex-1 sm:min-h-72'}>
          <ResponsiveContainer width="100%" height="100%" style={isRevenue ? undefined : { position: 'absolute', inset: 0 }}>
            <AreaChart data={data} margin={singlePoint
              ? { top: 40, right: 32, left: 32, bottom: 0 }
              : isRevenue
              ? { top: 8, right: 32, left: 0, bottom: 8 }
              : { top: 8, right: 20, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.25} />
                  <stop offset="100%" stopColor={isRevenue ? '#F3E8FF' : '#8B5CF6'} stopOpacity={isRevenue ? 0.25 : 0.08} />
                </linearGradient>
              </defs>
              {!singlePoint && <CartesianGrid strokeDasharray={isRevenue ? '4 4' : '3 3'} stroke={isRevenue ? '#E9D5FF' : '#E5E5E5'} vertical={false} />}
              <XAxis
                dataKey="date"
                {...axisStyle}
                height={isRevenue ? 36 : undefined}
                axisLine={{ stroke: axisLineStroke }}
                minTickGap={isRevenue ? 32 : 16}
                interval="preserveStartEnd"
                tickMargin={8}
                tickLine={false}
              />
              <YAxis
                {...axisStyle}
                hide={singlePoint}
                domain={isAllZero ? [0, 4_000_000] : [0, 'auto']}
                ticks={isAllZero ? [0, 1_000_000, 2_000_000, 3_000_000, 4_000_000] : undefined}
                allowDecimals={useMillions}
                width={useMillions ? 56 : 88}
                tickMargin={8}
                tickLine={false}
                axisLine={{ stroke: axisLineStroke }}
                tickFormatter={formatYAxisTick}
              />
              {!singlePoint && <Tooltip content={<CustomTooltip />} />}
              <Area
                type="monotone"
                isAnimationActive={isRevenue}
                dataKey="revenue"
                stroke="#7C3AED"
                strokeWidth={2}
                fillOpacity={1}
                fill={`url(#${gradientId})`}
                dot={showMarkers ? { r: singlePoint ? 5 : 3, fill: '#FFFFFF', strokeWidth: 2 } : false}
                activeDot={{ r: 5, fill: '#7C3AED', stroke: '#FFFFFF', strokeWidth: 2 }}
              >
                {singlePoint && (
                  <LabelList
                    dataKey="revenue"
                    position="top"
                    offset={12}
                    formatter={formatCurrency}
                    className="fill-primary-700 font-mono text-xl font-semibold tabular-nums"
                  />
                )}
              </Area>
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartWrapper>
  );
}
