import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { revenueService } from '@/services/revenue.service';
import type { RevenueRange, TransactionListParams } from '@/types/revenue.types';

export function useRevenueSummary(range: RevenueRange) {
  return useQuery({
    queryKey: ['revenue', 'summary', range],
    queryFn: () => revenueService.getSummary(range),
    placeholderData: keepPreviousData,
  });
}

export function useRevenueChart(range: RevenueRange) {
  return useQuery({
    queryKey: ['revenue', 'chart', range],
    queryFn: () => revenueService.getChart(range),
    placeholderData: keepPreviousData,
  });
}

export function useRevenueTransactions(params: TransactionListParams) {
  return useQuery({
    queryKey: ['revenue', 'transactions', params],
    queryFn: () => revenueService.getTransactions(params),
    placeholderData: keepPreviousData,
  });
}
