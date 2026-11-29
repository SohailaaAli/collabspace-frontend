import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiClient } from '@/shared/api/client';
import { mutationResult } from '@/shared/api/resource';

export const maxUploadBytes = 20 * 1024 * 1024;
const id = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const fileRow = z.object({
  id,
  name: z.string(),
  file_size: z.number().int().nonnegative(),
  file_size_formatted: z.string().nullish(),
  mime_type: z.string().nullish(),
  project_id: id.nullish(),
  task_id: id.nullish(),
  project: z.object({ id, name: z.string() }).nullish(),
  uploader: z.object({ id, name: z.string() }).nullish(),
  created_at: z.iso.datetime({ offset: true }),
});
export type FileRow = z.infer<typeof fileRow>;
const filePage = z.object({
  success: z.literal(true),
  data: z.object({
    data: z.array(fileRow),
    meta: z.object({ current_page: id, last_page: id }),
  }),
});

export function parseFilePage(payload: unknown, project?: number) {
  const page = filePage.parse(payload).data;
  if (
    project !== undefined &&
    page.data.some((file) => file.project_id !== project)
  )
    throw new Error('Unexpected project in file results');
  return page;
}

export function useFiles(project?: number, page = 1) {
  return useQuery({
    queryKey: ['files', project, page],
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<unknown>('/api/v1/files', {
        signal,
        params: { project_id: project, per_page: 15, page },
      });
      return response.status === 204
        ? null
        : parseFilePage(response.data, project);
    },
  });
}

export async function uploadProjectFile(
  project: number,
  file: File,
  name: string,
) {
  if (!file.size || file.size > maxUploadBytes)
    throw new Error('Invalid upload size');
  const form = new FormData();
  form.append('file', file);
  form.append('project_id', String(id.parse(project)));
  if (name) form.append('name', name);
  return mutationResult(await apiClient.post<unknown>('/api/v1/files', form));
}

export async function deleteFile(fileId: number) {
  return mutationResult(
    await apiClient.delete<unknown>('/api/v1/files/' + id.parse(fileId)),
  );
}

async function readFileBlob(fileId: number, signal?: AbortSignal) {
  const { data, headers } = await apiClient.get<Blob>(
    '/api/v1/files/' + id.parse(fileId) + '/download',
    { responseType: 'blob', signal },
  );
  if (!(data instanceof Blob)) throw new Error('Expected a binary file');
  const disposition = String(headers['content-disposition'] ?? '');
  if (
    !/^attachment\b/i.test(disposition) &&
    /(?:json|text\/html)/i.test(data.type)
  )
    throw new Error('Unexpected download response');
  return data;
}

export const previewTypes = ['image/png', 'image/jpeg', 'image/webp'];

export async function readImagePreview(fileId: number, signal?: AbortSignal) {
  const blob = await readFileBlob(fileId, signal);
  if (!previewTypes.includes(blob.type) || blob.size > maxUploadBytes)
    throw new Error('Unsupported preview');
  return blob;
}

export async function downloadFile(fileId: number, name: string) {
  const data = await readFileBlob(fileId);
  const safeName = name.replace(/[\\/:*?"<>|\p{Cc}\p{Cf}]/gu, '_').trim();
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download =
    safeName && !/^\.+$/.test(safeName) ? safeName : 'file-' + fileId;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
