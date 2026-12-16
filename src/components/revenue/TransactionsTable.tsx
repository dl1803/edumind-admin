'use client';

import React from 'react';
import { DataTable } from '@/components/data-table/DataTable';
import type { DataTableColumn } from '@/components/data-table/types';
import { StatusText } from '@/components/ui/StatusText';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import type { Transaction, TransactionStatus } from '@/types/revenue.types';

interface TransactionsTableProps {
  data: Transaction[];
  isLoading: boolean;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

const statusColors: Record<TransactionStatus, string> = {
  paid: 'text-success-700',
  pending: 'text-warning-700',
  failed: 'text-error-700',
  cancelled: 'text-neutral-600',
  expired: 'text-error-700',
};

const fields: DataTableColumn<Transaction>[] = [
  {
    key: 'orderCode',
    header: 'MÃ ĐƠN',
    cell: (row) => <span className="block break-words font-mono">{row.orderCode || '—'}</span>,
  },
  {
    key: 'student',
    header: 'HỌC VIÊN',
    cell: (row) => (
      <div>
        <span className="block break-words">{row.studentName || '—'}</span>
        <span
          className="block text-xs leading-[18px] tracking-[0.01em] text-neutral-500 [overflow-wrap:anywhere]"
          title={row.studentEmail}
        >
          {row.studentEmail.split(/(?=@)/).map((part) => <React.Fragment key={part}><wbr />{part}</React.Fragment>)}
        </span>
      </div>
    ),
  },
  {
    key: 'courseTitle',
    header: 'KHÓA HỌC',
    cell: (row) => <span className="block break-words">{row.courseTitle || '—'}</span>,
  },
  {
    key: 'amount',
    header: 'SỐ TIỀN',
    cell: (row) => <span className="font-mono tabular-nums text-primary-700 [overflow-wrap:anywhere]">{formatCurrency(row.amount)}</span>,
  },
  {
    key: 'paymentMethod',
    header: 'PHƯƠNG THỨC',
    cell: (row) => <span className="break-words">{row.paymentMethod || '—'}</span>,
  },
  {
    key: 'time',
    header: 'THỜI GIAN',
    cell: (row) => (
      <time
        dateTime={row.paidAt || row.createdAt || undefined}
        title={row.paidAt
          ? `Thanh toán: ${formatDateTime(row.paidAt)} · Tạo đơn: ${formatDateTime(row.createdAt)}`
          : `Tạo đơn: ${formatDateTime(row.createdAt)}`}
        className="font-mono tabular-nums"
      >
        {formatDateTime(row.paidAt || row.createdAt)}
      </time>
    ),
  },
  {
    key: 'status',
    header: 'TRẠNG THÁI',
    cell: ({ status }) => status ? (
      <StatusText
        status={status}
        labelOverride={status === 'failed' ? 'Thất bại' : undefined}
        className={`justify-center whitespace-normal leading-[18px] tracking-[0.02em] [&_svg]:hidden ${statusColors[status]}`}
      />
    ) : '—',
  },
];

const columns: DataTableColumn<Transaction>[] = fields.map((field) => ({
  ...field,
  align: 'center',
  headerAlign: 'center',
  className: 'px-1 py-1 text-center align-middle xl:px-2',
}));

export function TransactionsTable({
  data,
  isLoading,
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
}: TransactionsTableProps) {
  return (
    <DataTable<Transaction>
      data={data}
      columns={columns}
      rowKey={(row) => row.id}
      mode="server"
      className="
        min-w-0 [container-type:inline-size]
        [&_table]:min-w-0 [&_thead_tr]:whitespace-normal
        [&>div]:rounded-2xl [&>div]:border-primary-100 [&_.custom-scrollbar]:rounded-2xl
        [&_thead_tr]:h-14 [&_thead_tr]:bg-primary-50/20 [&_th]:font-bold [&_th]:leading-[18px]
        [&_th]:tracking-[0.02em] [&_th]:text-neutral-700 [&_tbody]:divide-neutral-100
        [&_tbody_tr]:h-14 [&_tbody_tr:hover]:bg-primary-50/40
        [&_td:not([colspan])]:text-sm [&_td:not([colspan])]:leading-[22px] [&_td:not([colspan])]:text-neutral-900
        [&_td_h3]:text-base [&_td_p]:leading-[18px] [&_td_p]:tracking-[0.01em]
        [&_.border-t]:rounded-b-2xl [&_.border-t]:leading-[18px] [&_.border-t]:tracking-[0.01em]
        [&_nav]:gap-2 [&_button]:h-10 [&_button]:px-3 [&_button]:py-2
        [&_button]:leading-[18px] [&_button]:tracking-[0.02em] [&_button[aria-current]]:bg-primary-700
      "
      isLoading={isLoading}
      searchable={false}
      page={page}
      pageSize={pageSize}
      total={total}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      entityName="giao dịch"
      emptyState={{
        title: 'Chưa có giao dịch nào.',
        description: 'Hãy chọn khoảng thời gian khác để xem giao dịch.',
      }}
    />
  );
}
