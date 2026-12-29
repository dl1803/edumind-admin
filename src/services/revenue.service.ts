import { apiClient } from './api-client';
import { unwrapBody } from '@/lib/unwrap';
import type { PaginatedResponse } from '@/types/api.types';
import type { RevenuePoint } from '@/types/dashboard.types';
import type {
  BackendRevenuePoint,
  BackendRevenueSummary,
  BackendTransaction,
  RevenueRange,
  RevenueSummary,
  Transaction,
  TransactionListParams,
  TransactionStatus,
} from '@/types/revenue.types';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const STATUSES: TransactionStatus[] = ['paid', 'pending', 'failed', 'cancelled', 'expired'];

function toNumber(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error('Số liệu doanh thu bị thiếu hoặc không hợp lệ.');
  }
  return value;
}

function toRangeParams(range: RevenueRange) {
  return { date_from: range.dateFrom, date_to: range.dateTo };
}

export function mapRevenueSummary(raw: BackendRevenueSummary | null | undefined): RevenueSummary {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Dữ liệu tổng hợp doanh thu không hợp lệ.');
  }
  return {
    totalRevenue: toNumber(raw.total_revenue),
    monthlyRevenue: toNumber(raw.monthly_revenue),
    successfulTransactions: toNumber(raw.successful_transactions),
    failedTransactions: toNumber(raw.failed_transactions),
  };
}

export function mapRevenueChart(body: unknown): RevenuePoint[] {
  const raw = body && typeof body === 'object' && !Array.isArray(body) && 'data' in body
    ? body.data
    : body;
  if (!Array.isArray(raw)) {
    throw new Error('Phản hồi biểu đồ doanh thu không đúng định dạng.');
  }
  return raw.map((point: BackendRevenuePoint) => {
    const date = typeof point?.date === 'string' ? point.date : '';
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
    return {
      date: match ? `${match[3]}/${match[2]}` : date,
      revenue: toNumber(point?.value),
    };
  });
}

export function mapTransaction(raw: BackendTransaction): Transaction {
  const status = typeof raw.status === 'string' ? raw.status.toLowerCase() : '';
  const orderCode = typeof raw.order_code === 'string' ? raw.order_code : '';
  return {
    id: typeof raw.id === 'string' ? raw.id : orderCode,
    orderCode,
    studentName: typeof raw.student_name === 'string' ? raw.student_name : '',
    studentEmail: typeof raw.student_email === 'string' ? raw.student_email : '',
    courseTitle: typeof raw.course_title === 'string' ? raw.course_title : '',
    amount: toNumber(raw.amount),
    status: STATUSES.find((candidate) => candidate === status) ?? null,
    paymentMethod: typeof raw.payment_method === 'string' ? raw.payment_method : '',
    paidAt: typeof raw.paid_at === 'string' ? raw.paid_at : null,
    createdAt: typeof raw.created_at === 'string' ? raw.created_at : '',
  };
}

export function parseTransactionList(
  body: unknown,
  page: number,
  pageSize: number
): PaginatedResponse<Transaction> {
  const wrapper: Record<string, unknown> | null =
    body && typeof body === 'object' && !Array.isArray(body) && 'data' in body ? body : null;
  const rawItems: unknown = Array.isArray(body) ? body : wrapper?.data;
  if (!Array.isArray(rawItems)) {
    throw new Error('Phản hồi danh sách giao dịch không đúng định dạng.');
  }
  const items = rawItems.map(mapTransaction);
  const total = typeof wrapper?.total === 'number' ? wrapper.total : items.length;
  const resolvedPageSize =
    typeof wrapper?.page_size === 'number' && wrapper.page_size > 0 ? wrapper.page_size : pageSize;
  return {
    items,
    total,
    page: typeof wrapper?.page === 'number' ? wrapper.page : page,
    pageSize: resolvedPageSize,
    totalPages:
      typeof wrapper?.total_pages === 'number'
        ? wrapper.total_pages
        : Math.max(1, Math.ceil(total / resolvedPageSize)),
  };
}

export const revenueService = {
  async getSummary(range: RevenueRange): Promise<RevenueSummary> {
    const response = await apiClient.get<unknown>('/admin/revenue/summary', {
      params: toRangeParams(range),
    });
    return mapRevenueSummary(unwrapBody<BackendRevenueSummary>(response.data, 'total_revenue'));
  },

  async getChart(range: RevenueRange): Promise<RevenuePoint[]> {
    const response = await apiClient.get<unknown>('/admin/revenue/chart', {
      params: toRangeParams(range),
    });
    return mapRevenueChart(response.data);
  },

  async getTransactions(params: TransactionListParams): Promise<PaginatedResponse<Transaction>> {
    const page = params.page ?? DEFAULT_PAGE;
    const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE;
    const response = await apiClient.get<unknown>('/admin/revenue/transactions', {
      params: {
        ...toRangeParams(params),
        page,
        page_size: pageSize,
        ...(params.status ? { status: params.status } : {}),
      },
    });
    return parseTransactionList(response.data, page, pageSize);
  },
};
