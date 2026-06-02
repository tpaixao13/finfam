import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiDelete } from '@/lib/api';
import { api } from '@/lib/api';

export interface NotificationSettings {
  id: string;
  enabled: boolean;
  botToken: string | null;
  chatId: string | null;
  sendHour: number;
  sendMinute: number;
  lastSentAt: string | null;
}

export interface UpdateNotificationPayload {
  enabled?: boolean;
  botToken?: string;
  chatId?: string;
  sendHour?: number;
  sendMinute?: number;
}

export function useNotificationSettings() {
  return useQuery<NotificationSettings | null>({
    queryKey: ['notifications', 'settings'],
    queryFn: () =>
      apiGet<NotificationSettings>('/notifications/settings').catch((err) => {
        if (err?.response?.status === 404) return null;
        throw err;
      }),
  });
}

export function useUpsertNotificationSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateNotificationPayload) =>
      api.put<NotificationSettings>('/notifications/settings', data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export function useTestNotification() {
  return useMutation({
    mutationFn: () => apiPost('/notifications/settings/test'),
  });
}

export function useDeleteNotificationSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiDelete('/notifications/settings'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
}
