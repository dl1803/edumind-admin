'use client';

import React from 'react';
import styles from './TransactionsTable.module.css';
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
  paid: 'bg-success-100 text-success-700',
  pending: 'bg-warning-100 text-warning-700',
  failed: 'bg-error-100 text-error-700',
  cancelled: 'bg-neutral-100 text-neutral-700',
  expired: 'bg-error-100 text-error-700',
};

const fields: DataTableColumn<Transaction>[] = [
  {
    key: 'orderCode',
    header: 'Mã đơn',
    width: '13%',
    cell: (row) => <span className="block font-mono text-xs font-medium [overflow-wrap:anywhere]">{row.orderCode || '—'}</span>,
  },
  {
    key: 'student',
    header: 'Học viên',
    width: '16%',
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
    header: 'Khóa học',
    width: '17%',
    cell: (row) => <span className="block break-words">{row.courseTitle || '—'}</span>,
  },
  {
    key: 'amount',
    header: 'Số tiền',
    align: 'right',
    width: '12%',
    cell: (row) => <span className="font-semibold tabular-nums text-neutral-900 [overflow-wrap:anywhere]">{formatCurrency(row.amount)}</span>,
  },
  {
    key: 'paymentMethod',
    header: 'Phương thức',
    align: 'center',
    width: '11%',
    cell: (row) => <span className="break-words">{row.paymentMethod || '—'}</span>,
  },
  {
    key: 'time',
    header: 'Thời gian',
    width: '19%',
    cell: (row) => (
      <div className="space-y-1 text-xs leading-[18px] tabular-nums">
        {row.paidAt && (
          <p>Thanh toán <time dateTime={row.paidAt}>{formatDateTime(row.paidAt)}</time></p>
        )}
        <p className="text-neutral-600">Tạo đơn <time dateTime={row.createdAt || undefined}>{formatDateTime(row.createdAt)}</time></p>
      </div>
    ),
  },
  {
    key: 'status',
    header: 'Trạng thái',
    align: 'center',
    width: '12%',
    cell: ({ status }) => status ? (
      <StatusText
        status={status}
        labelOverride={status === 'failed' ? 'Thất bại' : status === 'pending' ? 'Chờ thanh toán' : undefined}
        className={`justify-center rounded-md px-2 py-1 text-center whitespace-normal leading-[18px] tracking-[0.02em] [&_svg]:hidden ${statusColors[status]}`}
      />
    ) : '—',
  },
];

const columns: DataTableColumn<Transaction>[] = fields.map((field) => ({
  ...field,
  headerAlign: field.align ?? 'left',
  className: 'py-3 align-middle',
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
    <section className="min-w-0 rounded-xl border border-neutral-200 bg-white">
      <h2 className="px-5 py-4 text-lg font-semibold leading-[26px] text-neutral-900">Giao dịch</h2>
      <DataTable<Transaction>
        data={data}
        columns={columns}
        rowKey={(row) => row.id}
        mode="server"
        integrated
        className={`${styles.transactions} min-w-0 rounded-t-none border-0`}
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
    </section>
  );
}
