'use client';

import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { ChartWrapper } from '@/components/charts/ChartWrapper';
import { RevenuePoint } from '@/types/dashboard.types';
import { formatCurrency } from '@/lib/utils';

interface RevenueLineChartProps {
  data: RevenuePoint[];
  title: string;
  subtitle?: string;
  averagePerDay: number;
  actions?: React.ReactNode;
  emptyMessage?: string;
}

export function RevenueLineChart({
  data,
  title,
  subtitle,
  averagePerDay,
  actions,
  emptyMessage = 'Chưa có dữ liệu doanh thu trong khoảng thời gian này.',
}: RevenueLineChartProps) {

  // Custom Tooltip Recharts hiển thị tiếng Việt và định dạng VND
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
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
      actions={actions}
      footer={
        <div className="flex items-center gap-2">
          <span className="w-3 h-1 bg-primary-700 rounded-sm" />
          <span>
            Doanh thu trung bình/ngày:{' '}
            <strong className="text-neutral-900 font-mono tabular-nums">{formatCurrency(averagePerDay)}</strong>
          </span>
        </div>
      }
    >
      {data.length === 0 ? (
        <p className="h-52 flex items-center justify-center text-xs leading-[18px] tracking-[0.01em] text-neutral-500">
          {emptyMessage}
        </p>
      ) : (
        <div className="w-full h-52">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="chartRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#8B5CF6" stopOpacity={0.25} />
                  <stop offset="100%" stop-color="#8B5CF6" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F5F3FF" vertical={false} />
              <XAxis
                dataKey="date"
                stroke="#9CA3AF"
                fontSize={10}
                tickLine={false}
                fontFamily="JetBrains Mono"
              />
              <YAxis
                stroke="#9CA3AF"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                fontFamily="JetBrains Mono"
                tickFormatter={(val) => `${val / 1_000_000}tr`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#7C3AED"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#chartRevenueGrad)"
                activeDot={{ r: 5, fill: '#7C3AED', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartWrapper>
  );
}
