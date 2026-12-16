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
    : { stroke: '#9CA3AF', fontSize: 10, fontFamily: 'JetBrains Mono' };
  const useMillions = isRevenue && data.some(({ revenue }) => revenue >= 1_000_000);
  const showMarkers = isRevenue && data.length <= 31;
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
        <div className="bg-[#4C1D95] text-white px-3 py-1.5 rounded-lg shadow-lg text-xs font-mono font-bold">
          <p className="text-[10px] text-purple-200 font-sans">Ngày {label}</p>
          <p className="mt-0.5">{formatCurrency(payload[0].value)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <ChartWrapper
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
      className={isRevenue ? `!rounded-2xl !border-primary-100 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:leading-7 ${singlePoint ? '[&>div>div.relative]:min-h-0' : ''}` : undefined}
      footer={averagePerDay !== undefined && (
        <div className="flex items-center gap-2">
          <span className="w-3 h-1 bg-primary-700 rounded-sm" />
          <span>
            Doanh thu trung bình/ngày:{' '}
            <strong className="text-neutral-900 font-mono tabular-nums">{formatCurrency(averagePerDay)}</strong>
          </span>
        </div>
      )}
    >
      {data.length === 0 ? (
        <p className="h-52 flex items-center justify-center text-xs leading-[18px] tracking-[0.01em] text-neutral-500">
          {emptyMessage}
        </p>
      ) : (
        <div className={singlePoint ? 'h-24 w-full' : 'h-52 w-full'}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={singlePoint
              ? { top: 40, right: 32, left: 32, bottom: 0 }
              : isRevenue
              ? { top: 8, right: 32, left: 0, bottom: 8 }
              : { top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.25} />
                  <stop offset="100%" stopColor={isRevenue ? '#F3E8FF' : '#8B5CF6'} stopOpacity={isRevenue ? 0.25 : 0} />
                </linearGradient>
              </defs>
              {!singlePoint && <CartesianGrid strokeDasharray={isRevenue ? '4 4' : '3 3'} stroke={isRevenue ? '#E9D5FF' : '#F5F3FF'} vertical={false} />}
              <XAxis
                dataKey="date"
                {...axisStyle}
                height={isRevenue ? 36 : undefined}
                axisLine={isRevenue ? { stroke: '#E9D5FF' } : true}
                minTickGap={isRevenue ? 32 : undefined}
                interval={isRevenue ? 'preserveStartEnd' : 'preserveEnd'}
                tickMargin={isRevenue ? 8 : undefined}
                tickLine={false}
              />
              <YAxis
                {...axisStyle}
                hide={singlePoint}
                width={isRevenue ? (useMillions ? 56 : 88) : undefined}
                tickLine={false}
                axisLine={false}
                tickFormatter={isRevenue
                  ? (val) => formatNumber(useMillions ? val / 1_000_000 : val)
                  : (val) => `${val / 1_000_000}tr`}
              />
              {!singlePoint && <Tooltip content={<CustomTooltip />} />}
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#7C3AED"
                strokeWidth={isRevenue ? 2 : 3}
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
