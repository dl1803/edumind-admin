export type TransactionStatus = 'paid' | 'pending' | 'failed' | 'cancelled' | 'expired';

export interface RevenueRange {
  dateFrom: string;
  dateTo: string;
}

export interface BackendRevenueSummary {
  total_revenue?: number | null;
  monthly_revenue?: number | null;
  successful_transactions?: number | null;
  failed_transactions?: number | null;
}

export interface RevenueSummary {
  totalRevenue: number;
  monthlyRevenue: number;
  successfulTransactions: number;
  failedTransactions: number;
}

export interface BackendRevenuePoint {
  date?: string | null;
  value?: number | null;
}

export interface BackendTransaction {
  id?: string | null;
  order_code?: string | null;
  student_name?: string | null;
  student_email?: string | null;
  course_title?: string | null;
  amount?: number | null;
  status?: string | null;
  payment_method?: string | null;
  paid_at?: string | null;
  created_at?: string | null;
}

export interface Transaction {
  id: string;
  orderCode: string;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  amount: number;
  status: TransactionStatus | null;
  paymentMethod: string;
  paidAt: string | null;
  createdAt: string;
}

export interface TransactionListParams extends RevenueRange {
  page?: number;
  pageSize?: number;
  status?: TransactionStatus | '';
}
