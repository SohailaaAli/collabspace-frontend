import { z } from 'zod';
import { count, rate, month, monthlyPeriod, taskMonth } from './productivity';
import { taskPriorities, taskStatuses } from '@/features/tasks/model';

const projects = z.object({
  summary: z.object({
    total_projects: count,
    active_projects: count,
    delayed_projects: count,
    completed_projects: count,
    on_hold_projects: count,
    average_completion_rate: rate,
  }),
  projects: z.array(
    z.object({
      id: count.min(1),
      name: z.string(),
      status: z.string(),
      priority: z.string(),
      progress_percentage: rate,
      start_date: z.iso.date(),
      deadline: z.iso.date(),
      is_delayed: z.boolean(),
      teams_count: count,
      tasks_count: count,
      completed_tasks_count: count,
    }),
  ),
  chart: monthlyPeriod.extend({
    data: z.array(month.extend({ projects: count })),
  }),
});

const tasks = z.object({
  summary: z.object({
    total_tasks: count,
    completed_tasks: count,
    in_progress_tasks: count,
    in_review_tasks: count,
    pending_tasks: count,
    overdue_tasks: count,
    completion_rate: rate,
    on_time_completion_rate: rate,
  }),
  by_priority: z.record(z.enum(taskPriorities), count),
  by_status: z.record(z.enum(taskStatuses), count),
  chart: monthlyPeriod.extend({ data: z.array(taskMonth) }),
});

const teams = z.object({
  summary: z.object({
    total_teams: count,
    total_members: count,
    total_assigned_tasks: count,
  }),
  teams: z.array(
    z.object({
      team_id: count.min(1),
      team_name: z.string(),
      description: z.string().nullable(),
      members_count: count,
      active_projects_count: count,
      total_tasks: count,
      completed_tasks: count,
      pending_tasks: count,
      completion_rate: rate,
      workload_share_percentage: rate,
    }),
  ),
  filter: monthlyPeriod.extend({ applied: z.boolean() }),
});

type Schemas = {
  projects: typeof projects;
  tasks: typeof tasks;
  teams: typeof teams;
};
export type AggregateReport = {
  [K in keyof Schemas]: {
    kind: K;
    report: z.output<Schemas[K]>;
  };
}[keyof Schemas];

function decode<T extends z.ZodType>(schema: T, body: unknown) {
  const envelope = z
    .object({ success: z.literal(true), data: z.unknown() })
    .safeParse(body);
  return envelope.success
    ? schema.safeParse(envelope.data.data).data
    : undefined;
}

export function decodeAggregateReport(
  kind: AggregateReport['kind'],
  body: unknown,
): AggregateReport | undefined {
  switch (kind) {
    case 'projects': {
      const report = decode(projects, body);
      if (report) return { kind, report };
      break;
    }
    case 'tasks': {
      const report = decode(tasks, body);
      if (report) return { kind, report };
      break;
    }
    case 'teams': {
      const report = decode(teams, body);
      if (report) return { kind, report };
    }
  }
}
