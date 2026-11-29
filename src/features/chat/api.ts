import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiClient } from '@/shared/api/client';
import { mutationResult } from '@/shared/api/resource';
const identifier = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const text = z.string().trim().min(1);
const row = z.object({
  id: identifier,
  project_id: identifier,
  message: z.string(),
  sender: z.object({
    id: identifier,
    name: z.string(),
    avatar_url: z.string().nullish(),
  }),
  is_edited: z.boolean(),
  is_read_by_me: z.boolean(),
  readers_count: z.number().int().nonnegative(),
  created_at: z.iso.datetime({ offset: true }),
});
const schema = z.object({
  success: z.literal(true),
  data: z.object({
    data: z.array(row),
    meta: z.object({ current_page: identifier, last_page: identifier }),
  }),
});
export function decodeMessages(input: unknown, id: number) {
  const result = schema.parse(input).data;
  if (result.data.some((item) => item.project_id !== id))
    throw new Error('Unexpected project');
  return {
    ...result,
    data: [
      ...new Map(result.data.map((item) => [item.id, item])).values(),
    ].sort(
      (a, b) =>
        Date.parse(a.created_at) - Date.parse(b.created_at) || a.id - b.id,
    ),
  };
}
const path = (id: number) =>
  '/api/v1/projects/' + identifier.parse(id) + '/messages';
export function useMessages(id: number, page = 1) {
  return useQuery<ReturnType<typeof decodeMessages> | 'empty' | 'unmapped'>({
    queryKey: ['chat', id, 'messages', page],
    retry: false,
    refetchInterval: (query) =>
      query.state.status === 'success' ? 30000 : false,
    refetchIntervalInBackground: false,
    queryFn: async ({
      signal,
    }): Promise<ReturnType<typeof decodeMessages> | 'empty' | 'unmapped'> => {
      const result = await apiClient.get<unknown>(path(id), {
        signal,
        params: { page, per_page: 20 },
      });
      if (result.status === 204) return 'empty';
      if (
        z.object({ success: z.literal(false) }).safeParse(result.data).success
      )
        throw new Error('Request rejected');
      if (!schema.safeParse(result.data).success) return 'unmapped';
      const decoded = decodeMessages(result.data, id);
      if (decoded.meta.current_page !== page)
        throw new Error('Unexpected message page');
      return decoded;
    },
  });
}
export async function sendMessage(
  id: number,
  message: string,
  parent?: number,
) {
  return mutationResult(
    await apiClient.post<unknown>(path(id), {
      message: text.parse(message),
      ...(parent ? { parent_id: identifier.parse(parent) } : {}),
    }),
  );
}
export async function editMessage(
  id: number,
  message: FormDataEntryValue | null,
) {
  return mutationResult(
    await apiClient.patch<unknown>('/api/v1/messages/' + identifier.parse(id), {
      message: text.parse(message),
    }),
  );
}
export async function deleteMessage(id: number) {
  return mutationResult(
    await apiClient.delete<unknown>('/api/v1/messages/' + identifier.parse(id)),
  );
}
export async function markProjectMessagesRead(id: number) {
  return mutationResult(await apiClient.post<unknown>(path(id) + '/mark-read'));
}
