import { expect, it } from 'vitest';
import { parseFilePage } from './api';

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
