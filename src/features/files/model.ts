import { z } from 'zod';
import { laravelListPage } from '@/shared/api/laravel-page';

export const fileId = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const fileRow = z.object({
  id: fileId,
  name: z.string(),
  file_size: z.number().int().nonnegative(),
  file_size_formatted: z.string().nullish(),
  mime_type: z.string().nullish(),
  project_id: fileId.nullish(),
  task_id: fileId.nullish(),
  project: z.object({ id: fileId, name: z.string() }).nullish(),
  uploader: z.object({ id: fileId, name: z.string() }).nullish(),
  created_at: z.iso.datetime({ offset: true }),
});
export type FileRow = z.infer<typeof fileRow>;
const filePage = laravelListPage(fileRow);

export function parseFilePage(payload: unknown, project?: number) {
  const page = filePage.parse(payload).data;
  if (
    project !== undefined &&
    page.data.some((file) => file.project_id !== project)
  )
    throw new Error('Unexpected project in file results');
  return page;
}
