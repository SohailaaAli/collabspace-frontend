import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/shared/api/client';
import { mutationResult, readResource } from '@/shared/api/resource';

export const notificationKey = ['notifications'] as const;
const path = '/api/v1/notifications';

export function useNotifications(unread: boolean) {
  return useQuery<'empty' | 'unmapped'>({
    queryKey: [...notificationKey, unread],
    retry: false,
    refetchInterval: (query) =>
      query.state.status === 'success' ? 30_000 : false,
    refetchIntervalInBackground: false,
    queryFn: ({ signal }) =>
      readResource(
        path,
        signal,
        unread ? { per_page: 15, status: 'unread' } : { per_page: 15 },
      ),
  });
}

export async function markNotificationsRead() {
  return mutationResult(await apiClient.post<unknown>(path + '/mark-all-read'));
}
