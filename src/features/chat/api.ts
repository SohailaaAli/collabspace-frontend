import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiClient } from '@/shared/api/client';
import { mutationResult, readResource } from '@/shared/api/resource';

const projectId = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const text = z.string().trim().min(1);

function messages(id: number) {
  return '/api/v1/projects/' + projectId.parse(id) + '/messages';
}

export function useMessages(id: number) {
  return useQuery<'empty' | 'unmapped'>({
    queryKey: ['chat', id, 'messages'],
    retry: false,
    refetchInterval: (query) =>
      query.state.status === 'success' ? 30_000 : false,
    refetchIntervalInBackground: false,
    queryFn: ({ signal }) =>
      readResource(messages(id), signal, { per_page: 20 }),
  });
}

export async function sendMessage(id: number, message: string) {
  return mutationResult(
    await apiClient.post<unknown>(messages(id), {
      message: text.parse(message),
    }),
  );
}

export async function markProjectMessagesRead(id: number) {
  return mutationResult(
    await apiClient.post<unknown>(messages(id) + '/mark-read'),
  );
}
