import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiClient } from '@/shared/api/client';
import {
  assertRequestedPage,
  countedPageMeta,
} from '@/shared/api/laravel-page';
import { mutationResult } from '@/shared/api/resource';

export const notificationKey = ['notifications'] as const;
const path = '/api/v1/notifications';
const uuid = z.uuid();
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const id = count.min(1);
const mention = z.object({
  type: z.literal('chat_mention'),
  project_id: id,
  message_id: id,
});
const row = z.object({
  id: uuid,
  type: z.string(),
  title: z.string(),
  message: z.string(),
  data: z.unknown(),
  is_read: z.boolean(),
  read_at: z.iso.datetime({ offset: true }).nullable(),
  created_at: z.iso.datetime({ offset: true }),
});
const response = z.object({
  success: z.literal(true),
  data: z.array(row),
  meta: countedPageMeta.extend({ unread_count: count }),
});
export type Notification = z.infer<typeof row>;

export function notificationDestination(item: Notification) {
  if (item.type !== 'chat_mention') return undefined;
  const nested = mention.safeParse(item.data);
  return nested.success
    ? '/chats/' + nested.data.project_id + '?message=' + nested.data.message_id
    : undefined;
}

export function decodeNotifications(body: unknown, page: number) {
  if (z.object({ success: z.literal(false) }).safeParse(body).success)
    throw new Error('Request rejected');
  const parsed = response.safeParse(body);
  if (!parsed.success) return 'unmapped' as const;
  assertRequestedPage(parsed.data.meta, page);
  return parsed.data;
}

export function useNotifications(unread: boolean, page = 1, enabled = true) {
  return useQuery<ReturnType<typeof decodeNotifications> | 'empty'>({
    queryKey: [...notificationKey, unread, page],
    enabled,
    retry: false,
    refetchInterval: (query) =>
      query.state.status === 'success' ? 30_000 : false,
    refetchIntervalInBackground: false,
    queryFn: async ({ signal }) => {
      const result = await apiClient.get<unknown>(path, {
        signal,
        params: { per_page: 15, page, ...(unread ? { status: 'unread' } : {}) },
      });
      return result.status === 204
        ? ('empty' as const)
        : decodeNotifications(result.data, page);
    },
  });
}

export async function markNotificationsRead() {
  return mutationResult(await apiClient.post<unknown>(path + '/mark-all-read'));
}

export async function markNotificationRead(id: string) {
  return mutationResult(
    await apiClient.patch<unknown>(path + '/' + uuid.parse(id) + '/read'),
  );
}

export async function deleteNotification(id: string) {
  return mutationResult(
    await apiClient.delete<unknown>(path + '/' + uuid.parse(id)),
  );
}
