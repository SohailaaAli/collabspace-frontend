import { afterEach, expect, it, vi } from 'vitest';
import { apiClient } from '@/shared/api/client';
import { deleteFile, downloadFile, readFilePreview } from './api';
import { filePresentation, maxFileBytes } from './file-type';
import { Blob as NodeBlob } from 'node:buffer';
import { parseFilePage } from './model';

const file = {
  id: 71,
  name: 'Example.pdf',
  file_path: 'private/example.pdf',
  url: 'https://example.test/private/example.pdf',
  file_size: 0,
  file_size_formatted: '0 B',
  mime_type: 'application/pdf',
  project_id: 45,
  task_id: null,
  task: null,
  project: { id: 45, name: 'Example' },
  uploader: { id: 7, name: 'Example Operator', email: 'operator@example.test' },
  created_at: '2026-11-26T01:56:02+00:00',
};
const payload = {
  success: true,
  data: {
    data: [file],
    meta: { current_page: 2, last_page: 3 },
  },
};

it('maps the verified page and omits storage and private uploader fields', () => {
  const page = parseFilePage(payload, 45);
  expect(page.meta).toEqual({ current_page: 2, last_page: 3 });
  expect(page.data[0]).toEqual({
    id: 71,
    name: 'Example.pdf',
    file_size: 0,
    file_size_formatted: '0 B',
    mime_type: 'application/pdf',
    project_id: 45,
    task_id: null,
    project: { id: 45, name: 'Example' },
    uploader: { id: 7, name: 'Example Operator' },
    created_at: '2026-11-26T01:56:02+00:00',
  });
});

it('rejects rows outside the requested project and invalid metadata', () => {
  expect(() => parseFilePage(payload, 46)).toThrow();
  expect(() =>
    parseFilePage({ ...payload, data: { ...payload.data, meta: {} } }),
  ).toThrow();
});

afterEach(() => vi.restoreAllMocks());

it('requests a preview only through the authenticated binary endpoint and rejects active content', async () => {
  const get = vi
    .spyOn(apiClient, 'get')
    .mockResolvedValueOnce({
      data: new Blob(['fixture'], { type: 'image/png' }),
      headers: {},
    })
    .mockResolvedValueOnce({
      data: new Blob(['fixture'], { type: 'image/svg+xml' }),
      headers: {},
    });
  const { signal } = new AbortController();
  await expect(readFilePreview(71, 'image', signal)).resolves.toMatchObject({
    type: 'image/png',
  });
  expect(get).toHaveBeenNthCalledWith(1, '/api/v1/files/71/download', {
    responseType: 'blob',
    signal,
  });
  await expect(readFilePreview(71, 'image')).rejects.toThrow(
    'Unsupported preview',
  );
});

it.each([
  ['document', ' Application/PDF; charset=binary ', 'pdf', 'pdf'],
  ['photo.JPEG', null, 'image', 'image'],
  ['motion.GIF', 'image/gif', 'image', 'image'],
  ['handout.docx', 'application/octet-stream', 'word', undefined],
  ['budget', 'application/vnd.ms-excel', 'spreadsheet', undefined],
  ['budget.csv', 'text/plain', 'spreadsheet', undefined],
  ['bundle.rar', null, 'archive', undefined],
  ['bundle', 'application/zip', 'archive', undefined],
  ['misleading.pdf', 'text/html', 'generic', undefined],
  ['vector.svg', 'image/svg+xml', 'generic', undefined],
  ['unknown.bin', null, 'generic', undefined],
])(
  'classifies %s using MIME and a constrained extension fallback',
  (name, mime_type, kind, preview) => {
    expect(filePresentation({ name, mime_type })).toEqual({ kind, preview });
  },
);

it('keeps empty and oversized files downloadable without offering a preview', () => {
  for (const file_size of [0, maxFileBytes + 1])
    expect(filePresentation({ name: 'report.pdf', file_size })).toEqual({
      kind: 'pdf',
      preview: undefined,
    });
});

it('accepts PDF bytes from the authenticated endpoint and rejects mislabeled content', async () => {
  vi.stubGlobal('Blob', NodeBlob);
  const get = vi.spyOn(apiClient, 'get');
  get.mockResolvedValueOnce({
    data: new Blob(['%PDF-1.7'], { type: 'application/octet-stream' }),
    headers: {},
  });
  get.mockResolvedValueOnce({
    data: new Blob(['<html>'], { type: 'application/pdf' }),
    headers: {},
  });
  get.mockResolvedValueOnce({
    data: new Blob(['%PDF-1.7'], { type: 'text/html' }),
    headers: { 'content-disposition': 'attachment' },
  });
  try {
    await expect(readFilePreview(71, 'pdf')).resolves.toMatchObject({
      type: 'application/pdf',
    });
    await expect(readFilePreview(71, 'pdf')).rejects.toThrow(
      'Unsupported preview',
    );
    await expect(readFilePreview(71, 'pdf')).rejects.toThrow(
      'Unsupported preview',
    );
    expect(get).toHaveBeenNthCalledWith(1, '/api/v1/files/71/download', {
      responseType: 'blob',
      signal: undefined,
    });
  } finally {
    vi.unstubAllGlobals();
  }
});

it('uses only the documented file deletion endpoint', async () => {
  const remove = vi
    .spyOn(apiClient, 'delete')
    .mockResolvedValue({ status: 204 });
  await expect(deleteFile(71)).resolves.toBe('confirmed');
  expect(remove).toHaveBeenCalledExactlyOnceWith('/api/v1/files/71');
});

it('removes the download anchor and revokes its URL even if activation throws', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('URL', {
    createObjectURL: () => 'blob:fixture-download',
    revokeObjectURL: vi.fn(),
  });
  vi.spyOn(apiClient, 'get').mockResolvedValue({
    data: new Blob(['fixture'], { type: 'application/pdf' }),
    headers: {},
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
    throw new Error('Activation failed');
  });
  try {
    await expect(downloadFile(71, 'Example.pdf')).rejects.toThrow(
      'Activation failed',
    );
    expect(document.querySelector('a[download]')).toBeNull();
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith(
      'blob:fixture-download',
    );
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
