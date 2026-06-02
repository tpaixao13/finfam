import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api';

export interface CreditCard {
  id: string;
  name: string;
  bank: string | null;
  closingDay: number;
  dueDay: number;
  lastFourDigits: string | null;
  color: string;
  isActive: boolean;
  userId: string;
}

export interface CreateCreditCardPayload {
  name: string;
  bank?: string;
  closingDay: number;
  dueDay: number;
  lastFourDigits?: string;
  color?: string;
}

export function useCreditCards() {
  return useQuery<CreditCard[]>({
    queryKey: ['credit-cards'],
    queryFn: () => apiGet('/credit-cards'),
  });
}

export function useCreateCreditCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCreditCardPayload) => apiPost<CreditCard>('/credit-cards', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['credit-cards'] }),
  });
}

export function useUpdateCreditCard(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<CreateCreditCardPayload>) => apiPatch<CreditCard>(`/credit-cards/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['credit-cards'] }),
  });
}

export function useDeleteCreditCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete(`/credit-cards/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['credit-cards'] }),
  });
}
