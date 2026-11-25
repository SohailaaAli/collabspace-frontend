import { z } from 'zod';
import { apiClient } from '@/shared/api/client';
import type { DashboardState } from './model';

const metric = z.number().int().nonnegative();
export const timelinePoints = z.array(
  z.object({
    label: z.string(),
    month: z.union([z.string(), z.number()]),
    month_number: z.number().int().min(1).max(12),
    year: z.number().int(),
    is_future: z.boolean(),
    projects: metric,
    created_tasks: metric,
    completed_tasks: metric,
  }),
);
const items = z.object({ items: z.array(z.unknown()) });
const paginated = items.extend({ pagination: z.object({}).passthrough() });
const dashboard = z.object({
  success: z.literal(true),
  data: z.object({
    overview: z.object({
      projects: metric,
      tasks: metric,
      meetings: metric,
      teams: metric,
    }),
    project_overview: z.object({
      period: z.unknown(),
      year: z.unknown(),
      from: z.unknown(),
      to: z.unknown(),
      group_by: z.unknown(),
      data: z.unknown(),
    }),
    active_projects: paginated,
    tasks: paginated,
    teams: paginated,
    recent_files: paginated,
    recent_activity: paginated,
    upcoming_meetings: items,
  }),
});

export type LiveDashboard = z.infer<typeof dashboard>['data'];

export async function fetchDashboard(
  signal: AbortSignal,
): Promise<DashboardState> {
  const response = await apiClient.get<unknown>('/api/v1/dashboard', {
    signal,
  });
  if (response.status === 204) return { kind: 'empty' };
  const parsed = dashboard.safeParse(response.data);
  return parsed.success
    ? { kind: 'live', data: parsed.data.data }
    : { kind: 'unmapped' };
}
