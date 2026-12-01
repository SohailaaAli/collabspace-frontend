import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/shared/api/client';
import { assertRequestedPage } from '@/shared/api/laravel-page';
import { mutationResult } from '@/shared/api/resource';
import { fileId as fileIdentifier, parseFilePage } from './model';
import { filePresentation, maxFileBytes, normalizeFileMime } from './file-type';
import type { PreviewKind } from './file-type';

export const maxUploadBytes = maxFileBytes;

export function useFiles(project?: number, page = 1) {
  return useQuery({
    queryKey: ['files', project, page],
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<unknown>('/api/v1/files', {
        signal,
        params: { project_id: project, per_page: 15, page },
      });
      if (response.status === 204) return null;
      const decoded = parseFilePage(response.data, project);
      assertRequestedPage(decoded.meta, page);
      return decoded;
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
  form.append('project_id', String(fileIdentifier.parse(project)));
  if (name) form.append('name', name);
  return mutationResult(await apiClient.post<unknown>('/api/v1/files', form));
}

export async function deleteFile(fileId: number) {
  return mutationResult(
    await apiClient.delete<unknown>(
      '/api/v1/files/' + fileIdentifier.parse(fileId),
    ),
  );
}

async function readFileBlob(fileId: number, signal?: AbortSignal) {
  const { data, headers } = await apiClient.get<Blob>(
    '/api/v1/files/' + fileIdentifier.parse(fileId) + '/download',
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

export async function readFilePreview(
  fileId: number,
  kind: PreviewKind,
  signal?: AbortSignal,
) {
  const blob = await readFileBlob(fileId, signal);
  const mime = normalizeFileMime(blob.type);
  if (blob.size > 0 && blob.size <= maxFileBytes) {
    if (
      kind === 'image' &&
      filePresentation({ name: '', mime_type: mime }).preview === 'image'
    )
      return blob;
    if (
      kind === 'pdf' &&
      ['', 'application/pdf', 'application/octet-stream'].includes(mime)
    ) {
      const header = new Uint8Array(await blob.slice(0, 5).arrayBuffer());
      if (header.length === 5 && String.fromCharCode(...header) === '%PDF-')
        return blob.slice(0, blob.size, 'application/pdf');
    }
  }
  throw new Error('Unsupported preview');
}

export async function downloadFile(fileId: number, name: string) {
  const data = await readFileBlob(fileId);
  const safeName = name.replace(/[\\/:*?"<>|\p{Cc}\p{Cf}]/gu, '_').trim();
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download =
    safeName && !/^\.+$/.test(safeName) ? safeName : 'file-' + fileId;
  try {
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
