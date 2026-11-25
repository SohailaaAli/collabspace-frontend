import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/shared/api/client';
import { mutationResult, readResource } from '@/shared/api/resource';

export const maxUploadBytes = 20 * 1024 * 1024;

export function useProjectFiles(id: number, search: string) {
  return useQuery({
    queryKey: ['files', id, search],
    retry: false,
    queryFn: ({ signal }) =>
      readResource('/api/v1/files', signal, {
        project_id: id,
        per_page: 15,
        search: search || undefined,
      }),
  });
}

export async function uploadProjectFile(id: number, file: File, name: string) {
  if (!file.size || file.size > maxUploadBytes)
    throw new Error('Invalid upload size');
  const form = new FormData();
  form.append('file', file);
  form.append('project_id', String(id));
  if (name) form.append('name', name);
  return mutationResult(await apiClient.post<unknown>('/api/v1/files', form));
}

export async function deleteFile(id: number) {
  return mutationResult(await apiClient.delete<unknown>('/api/v1/files/' + id));
}

export async function downloadFile(id: number) {
  const { data, headers } = await apiClient.get<Blob>(
    '/api/v1/files/' + id + '/download',
    { responseType: 'blob' },
  );
  if (!(data instanceof Blob)) throw new Error('Expected a binary file');
  const disposition = String(headers['content-disposition'] ?? '');
  if (
    !/^attachment\b/i.test(disposition) &&
    /(?:json|text\/html)/i.test(data.type)
  )
    throw new Error('Unexpected download response');
  const match = /(?:^|;)\s*filename="?([^";]+)"?/i.exec(disposition);
  const safeName = match?.[1]
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\p{Cc}/gu, '_')
    .trim();
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName || 'file-' + id;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
