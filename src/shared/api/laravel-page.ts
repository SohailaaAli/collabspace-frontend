import { z } from 'zod';

const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const positive = count.min(1);
const pageMeta = z.object({ current_page: positive, last_page: positive });

export const countedPageMeta = pageMeta.extend({
  per_page: positive,
  total: count,
});

export function laravelPage<Row extends z.ZodType, Meta extends z.ZodType>(
  row: Row,
  meta: Meta,
) {
  return z.object({
    success: z.literal(true),
    data: z.object({ data: z.array(row), meta }),
  });
}

export function laravelListPage<Row extends z.ZodType>(row: Row) {
  return laravelPage(row, pageMeta);
}

export function assertRequestedPage(
  meta: { current_page: number },
  requested: number,
) {
  if (meta.current_page !== requested)
    throw new Error('Response page does not match the requested page');
}
