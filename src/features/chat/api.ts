import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiClient } from '@/shared/api/client';
import {
  assertRequestedPage,
  laravelListPage,
} from '@/shared/api/laravel-page';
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
const schema = laravelListPage(row);
function normalizeMessages(result: z.infer<typeof schema>['data'], id: number) {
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
  return useQuery<ReturnType<typeof normalizeMessages> | 'empty' | 'unmapped'>({
    queryKey: ['chat', id, 'messages', page],
    retry: false,
    refetchInterval: (query) =>
      query.state.status === 'success' ? 30000 : false,
    refetchIntervalInBackground: false,
    queryFn: async ({
      signal,
    }): Promise<
      ReturnType<typeof normalizeMessages> | 'empty' | 'unmapped'
    > => {
      const result = await apiClient.get<unknown>(path(id), {
        signal,
        params: { page, per_page: 20 },
      });
      if (result.status === 204) return 'empty';
      if (
        z.object({ success: z.literal(false) }).safeParse(result.data).success
      )
        throw new Error('Request rejected');
      const parsed = schema.safeParse(result.data);
      if (!parsed.success) return 'unmapped';
      assertRequestedPage(parsed.data.data.meta, page);
      return normalizeMessages(parsed.data.data, id);
    },
  });
}
export async function sendMessage(
  id: number,
  message: string,
  parent?: number,
  references?: { file?: number; mentions: number[] },
) {
  return mutationResult(
    await apiClient.post<unknown>(path(id), {
      message: text.parse(message),
      ...(parent ? { parent_id: identifier.parse(parent) } : {}),
      ...(references?.file
        ? { file_attachment_id: identifier.parse(references.file) }
        : {}),
      ...(references?.mentions.length
        ? { mentions: z.array(identifier).parse(references.mentions) }
        : {}),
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
