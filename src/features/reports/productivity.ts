import { z } from 'zod';

export const count = z
  .number()
  .int()
  .nonnegative()
  .max(Number.MAX_SAFE_INTEGER);
export const rate = z.number().min(0).max(100);
export const month = z.object({
  label: z.string(),
  month: z.string(),
  month_number: z.number().int().min(1).max(12),
  year: z.number().int().min(1).max(9999),
  is_future: z.boolean(),
  completed_tasks: count,
});
export const taskMonth = month.extend({ created_tasks: count });
export const monthlyPeriod = z.object({
  period: z.literal('year'),
  year: z.number().int().min(1).max(9999),
  from: z.iso.date(),
  to: z.iso.date(),
  group_by: z.literal('month'),
});

const personal = z.object({
  success: z.literal(true),
  data: z.object({
    user: z.object({ id: count.min(1), name: z.string() }),
    tasks: z.object({
      total_assigned: count,
      completed: count,
      in_progress: count,
      pending: count,
      overdue: count,
      completion_rate: rate,
      on_time_rate: rate,
    }),
    meetings: z.object({
      total_invited: count,
      attended: count,
      attendance_rate: rate,
    }),
    files: z.object({
      uploaded_count: count,
      total_size_bytes: count,
      formatted_size: z.string(),
    }),
    productivity: z.object({ score: rate, performance_level: z.string() }),
    chart: monthlyPeriod.extend({ data: z.array(taskMonth) }),
  }),
});

export type PersonalProductivity = z.output<typeof personal>['data'];

export function decodePersonalProductivity(payload: unknown) {
  return personal.safeParse(payload).data?.data;
}
