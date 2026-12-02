import { z } from 'zod';

const count = z.number().int().nonnegative();
const hours = z.number().nonnegative();
export function readProfileStats(value: unknown) {
  const fields = z.record(z.string(), z.unknown()).safeParse(value);
  const stats = fields.data;
  return {
    completed: count.safeParse(stats?.completed_tasks).data,
    total: count.safeParse(stats?.total_tasks).data,
    hours: hours.safeParse(stats?.hours_worked).data,
  };
}

export function passwordErrors(
  current: string,
  next: string,
  confirmation: string,
) {
  return {
    current: current ? undefined : 'passwordRequired',
    next: next.length >= 8 ? undefined : 'passwordMin',
    confirmation: !confirmation
      ? 'confirmRequired'
      : confirmation !== next
        ? 'passwordMatch'
        : undefined,
  } as const;
}
