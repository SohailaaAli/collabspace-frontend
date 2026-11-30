import { expect, it } from 'vitest';
import { z } from 'zod';
import { countedPageMeta, laravelListPage, laravelPage } from './laravel-page';

it('keeps row validation and required metadata specific to the calling endpoint', () => {
  const projectRows = z.object({ name: z.string() });
  const counted = laravelPage(projectRows, countedPageMeta);
  const basic = laravelListPage(z.object({ filename: z.string() }));
  const meta = { current_page: 1, last_page: 1 };
  const response = {
    success: true,
    data: { data: [{ filename: 'Example.pdf' }], meta },
  };
  expect(basic.parse(response).data.meta).toEqual(meta);
  expect(counted.safeParse(response).success).toBe(false);
  expect(
    counted.parse({
      success: true,
      data: { data: [], meta: { ...meta, per_page: 15, total: 0 } },
    }).data.meta.total,
  ).toBe(0);
  expect(
    basic.safeParse({
      success: true,
      data: { ...response.data, data: [{ name: 'Wrong row' }] },
    }).success,
  ).toBe(false);
});
