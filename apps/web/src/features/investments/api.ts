import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api';

export interface Investment {
  id: string;
  userId: string;
  description: string;
  amount: number;
  investmentType: 'fixed_income' | 'crypto' | 'stocks' | 'real_estate';
  annualRate: number | null;
  cryptoCoin: string | null;
  cryptoBuyPrice: number | null;
  cryptoQuantity: number | null;
  year: number;
  month: number;
  notes: string | null;
}

export interface CreateInvestmentPayload {
  description: string;
  amount: number;
  investmentType: 'fixed_income' | 'crypto' | 'stocks' | 'real_estate';
  annualRate?: number;
  cryptoCoin?: string;
  cryptoBuyPrice?: number;
  cryptoQuantity?: number;
  year: number;
  month: number;
  notes?: string;
}

export function useInvestments() {
  return useQuery<Investment[]>({
    queryKey: ['investments'],
    queryFn: () => apiGet('/investments'),
  });
}

export function useCreateInvestment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateInvestmentPayload) => apiPost<Investment>('/investments', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['investments'] }),
  });
}

export function useUpdateInvestment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<CreateInvestmentPayload>) => apiPatch<Investment>(`/investments/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['investments'] }),
  });
}

export function useDeleteInvestment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete(`/investments/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['investments'] }),
  });
}
