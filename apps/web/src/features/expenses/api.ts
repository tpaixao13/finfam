import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api';

export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  paymentMethod: string;
  bank: string | null;
  year: number;
  month: number;
  day: number;
  paid: boolean;
  notes: string | null;
  userId: string;
  creditCardId: string | null;
  billingYear: number | null;
  billingMonth: number | null;
}

export interface ExpenseSummaryRow {
  userId: string;
  category: string;
  total: string;
  count: string;
}

export interface CreateExpensePayload {
  description: string;
  amount: number;
  category: string;
  paymentMethod: string;
  bank?: string;
  year: number;
  month: number;
  day: number;
  paid?: boolean;
  notes?: string;
  creditCardId?: string;
}

export function useExpenses(year: number, month: number) {
  return useQuery<{ items: Expense[]; total: number }>({
    queryKey: ['expenses', year, month],
    queryFn: () => apiGet(`/expenses?year=${year}&month=${month}&limit=100`),
  });
}

export function useExpenseSummary(year: number, month: number) {
  return useQuery<ExpenseSummaryRow[]>({
    queryKey: ['expenses', 'summary', year, month],
    queryFn: () => apiGet(`/expenses/summary?year=${year}&month=${month}`),
  });
}

export function useCreateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateExpensePayload) => apiPost<Expense>('/expenses', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['expenses'] }),
  });
}

export function useUpdateExpense(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<CreateExpensePayload>) => apiPatch<Expense>(`/expenses/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['expenses'] }),
  });
}

export function useTogglePaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiPatch(`/expenses/${id}/toggle-paid`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['expenses'] }),
  });
}

export function useDeleteExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete(`/expenses/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['expenses'] }),
  });
}
