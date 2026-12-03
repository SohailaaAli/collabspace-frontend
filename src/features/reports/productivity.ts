import { z } from 'zod';

const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const rate = z.number().min(0).max(100);
const month = z.object({
  label: z.string(),
  month: z.string(),
  month_number: z.number().int().min(1).max(12),
  year: z.number().int().min(1).max(9999),
  is_future: z.boolean(),
  created_tasks: count,
  completed_tasks: count,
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
    chart: z.object({
      period: z.literal('year'),
      year: z.number().int().min(1).max(9999),
      from: z.iso.date(),
      to: z.iso.date(),
      group_by: z.literal('month'),
      data: z.array(month),
    }),
  }),
});

export type PersonalProductivity = z.output<typeof personal>['data'];

export function decodePersonalProductivity(payload: unknown) {
  return personal.safeParse(payload).data?.data;
}
