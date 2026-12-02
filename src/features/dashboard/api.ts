import { z } from 'zod';
import { apiClient, startupRequestTimeoutMs } from '@/shared/api/client';
import type { DashboardState } from './model';

const metric = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const count = z.union([
  metric,
  z.string().regex(/^\d+$/).transform(Number).pipe(metric),
]);
export const timelinePoints = z.array(
  z.object({
    label: z.string(),
    month: z.union([z.string(), z.number()]).nullish(),
    month_number: count.pipe(z.number().min(1).max(12)),
    year: count,
    is_future: z.boolean(),
    projects: count,
    created_tasks: count,
    completed_tasks: count,
  }),
);
const object = z.record(z.string(), z.unknown());
const collection = z.object({
  items: z.array(z.unknown()).nullable(),
  pagination: z.unknown().optional(),
});
const envelope = z.object({ success: z.boolean(), data: object.nullish() });
const counters = ['projects', 'tasks', 'meetings', 'teams'] as const;
const collections = [
  'active_projects',
  'tasks',
  'teams',
  'recent_files',
  'recent_activity',
  'upcoming_meetings',
] as const;
type Counter = (typeof counters)[number];
type Collection = (typeof collections)[number];
type Items = z.infer<typeof collection>;
const id = metric.min(1);
const identity = z.object({ id, name: z.string() });
const pagination = z.object({
  current_page: metric.min(1),
  per_page: metric.min(1),
  total: metric,
});
const paginatedCollection = collection.extend({ pagination });
export const dashboardRows = {
  upcoming_meetings: z.object({
    id,
    title: z.string().trim().min(1),
    date: z.iso.date(),
    start_time: z.iso.time({ precision: 0 }),
    end_time: z.iso.time({ precision: 0 }),
    meeting_link: z.string().nullable(),
    project: identity,
    creator: identity,
    participants: z.array(z.unknown()),
  }),
  tasks: identity.extend({
    priority: z.string(),
    status: z.string(),
    status_label: z.string(),
    due_date: z.iso.date().nullable(),
    project: identity,
    assignee: identity.nullable(),
  }),
  recent_activity: z.object({
    id,
    category: z.string(),
    action: z.string(),
    description: z.string(),
    user: identity.extend({ avatar_url: z.string().nullable() }),
    created_at: z.iso.datetime({ offset: true }),
  }),
  active_projects: identity.extend({
    progress: z.number().min(0).max(100),
    tasks_total: count.nullable(),
    tasks_completed: count.nullable(),
  }),
  teams: identity.extend({
    description: z.string().nullable(),
    members_count: count,
    projects_count: count,
  }),
  recent_files: identity.extend({
    mime_type: z.string().nullish(),
    file_size_formatted: z.string(),
    uploaded_by: identity,
    project: identity,
    created_at: z.iso.datetime({ offset: true }),
  }),
};

export function decodeDashboardRows<Schema extends z.ZodType>(
  schema: Schema,
  items: Items | null | undefined,
) {
  const rows: z.output<Schema>[] = [];
  let incomplete = false;
  for (const value of items?.items ?? []) {
    const parsed = z.safeParse(schema, value);
    if (parsed.success) rows.push(parsed.data);
    else incomplete = true;
  }
  return { rows, incomplete };
}
export type LiveDashboard = {
  overview: Partial<Record<Counter, number | null>>;
  project_overview?: Record<string, unknown> | null;
} & Partial<Record<Collection, Items | null>>;

export class DashboardRejection extends Error {}

export function decodeDashboard(body: unknown): DashboardState {
  const result = envelope.safeParse(body);
  if (!result.success) return { kind: 'unmapped' };
  if (!result.data.success) throw new DashboardRejection();
  const raw = result.data.data;
  if (raw === undefined) return { kind: 'unmapped' };
  if (raw === null) return { kind: 'empty' };
  const overview = object.safeParse(raw.overview);
  const data: LiveDashboard = { overview: {} };
  if (overview.success) {
    for (const key of counters) {
      const parsed = count.nullable().safeParse(overview.data[key]);
      if (parsed.success) data.overview[key] = parsed.data;
    }
  }
  const timeline = object.nullable().safeParse(raw.project_overview);
  if (timeline.success) data.project_overview = timeline.data;
  for (const key of collections) {
    const schema =
      key === 'tasks' || key === 'recent_activity'
        ? paginatedCollection
        : collection;
    const parsed = schema.nullable().safeParse(raw[key]);
    if (parsed.success) data[key] = parsed.data;
  }
  return Object.keys(data.overview).length || Object.keys(data).length > 1
    ? { kind: 'live', data }
    : { kind: 'unmapped' };
}

export async function fetchDashboard(
  signal: AbortSignal,
): Promise<DashboardState> {
  const response = await apiClient.get<unknown>('/api/v1/dashboard', {
    signal,
    timeout: startupRequestTimeoutMs,
  });
  return response.status === 204
    ? { kind: 'empty' }
    : decodeDashboard(response.data);
}
