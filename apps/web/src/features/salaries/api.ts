import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api';

export interface Salary {
  id: string;
  userId: string;
  company: string | null;
  amount: number;
  incomeType: 'fixed' | 'variable';
  paymentDay: number | null;
  paymentDayType: 'fixed' | 'business_day';
  received: boolean;
  year: number;
  month: number;
}

export interface CreateSalaryPayload {
  year: number;
  month: number;
  amount: number;
  company?: string;
  incomeType?: 'fixed' | 'variable';
  paymentDay?: number;
  paymentDayType?: 'fixed' | 'business_day';
  received?: boolean;
}

export function useSalaries(year: number, month: number) {
  return useQuery<Salary[]>({
    queryKey: ['salaries', year, month],
    queryFn: () => apiGet(`/salaries?year=${year}&month=${month}`),
  });
}

export function useCreateSalary() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateSalaryPayload) => apiPost<Salary>('/salaries', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['salaries'] }),
  });
}

export function useToggleReceived() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiPatch(`/salaries/${id}/toggle-received`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['salaries'] }),
  });
}

export function useDeleteSalary() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete(`/salaries/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['salaries'] }),
  });
}
