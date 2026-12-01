import { z } from 'zod';
import { resourceId } from '@/shared/api/resource';
import { countedPageMeta } from '@/shared/api/laravel-page';

export const taskStatuses = [
  'Pending',
  'In Progress',
  'In Review',
  'Completed',
] as const;
export const taskPriorities = ['Low', 'Medium', 'High', 'Critical'] as const;
export const taskStatus = z.enum(taskStatuses);
export const taskPriority = z.enum(taskPriorities);
export type TaskStatus = z.infer<typeof taskStatus>;
export const taskId = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const name = z.string().trim().min(1).max(255);
const assignee = z.object({
  id: taskId,
  name,
  avatar_url: z.string().nullish(),
  job_title: z.string().nullish(),
});

export const taskUpdate = z.object({
  name,
  priority: taskPriority,
  status: taskStatus,
});
export const taskCreate = taskUpdate.omit({ status: true }).extend({
  project_id: z.union([taskId, resourceId]),
  assigned_to: z.union([taskId, resourceId]).optional(),
  description: z.string().trim().optional(),
  due_date: z.iso.date().optional(),
  status: taskStatus.optional(),
});

const taskRow = z.object({
  project_id: taskId.nullish(),
  id: taskId,
  name,
  description: z.string().nullish(),
  priority: taskPriority.nullish(),
  due_date: z.iso.date().nullish(),
  assigned_to: taskId.nullish(),
  assignee: assignee.nullish().catch(undefined),
  status: taskStatus.optional(),
});
export type Task = z.infer<typeof taskRow> & { status: TaskStatus };
const assignmentResponse = z.object({
  id: taskId,
  assigned_to: taskId,
  assignee,
});

export function decodeTaskAssignment(
  body: unknown,
  id: number,
  assignedTo: number,
) {
  const parsed = z.object({ data: assignmentResponse }).safeParse(body);
  if (!parsed.success) return undefined;
  const assignment = parsed.data.data;
  return assignment.id === id &&
    assignment.assigned_to === assignedTo &&
    assignment.assignee.id === assignedTo
    ? assignment
    : undefined;
}

export function reconcileTaskAssignee(task: Task, previous?: Task): Task {
  const assignedTo =
    task.assigned_to === undefined ? task.assignee?.id : task.assigned_to;
  const candidate =
    task.assignee ??
    (assignedTo === previous?.assigned_to ? previous?.assignee : undefined);
  return {
    ...task,
    assigned_to: assignedTo,
    assignee:
      candidate && candidate.id !== assignedTo
        ? undefined
        : (candidate ?? task.assignee),
  };
}

export function reconcileTaskCollection(
  current: TaskCollection,
  previous?: TaskCollection,
) {
  const byId = new Map(previous?.tasks.map((task) => [task.id, task]));
  return {
    ...current,
    tasks: current.tasks.map((task) =>
      reconcileTaskAssignee(task, byId.get(task.id)),
    ),
  };
}
const columns = {
  pending: 'Pending',
  in_progress: 'In Progress',
  in_review: 'In Review',
  completed: 'Completed',
} as const;
const board = z.object({
  pending: z.array(z.unknown()),
  in_progress: z.array(z.unknown()),
  in_review: z.array(z.unknown()),
  completed: z.array(z.unknown()),
});
const envelope = z.object({
  success: z.boolean(),
  data: z.unknown().optional(),
});
const items = z.object({ items: z.array(z.unknown()) });
const taskPage = z.object({
  data: z.array(z.unknown()),
  meta: countedPageMeta.extend({
    from: taskId.nullish(),
    to: taskId.nullish(),
  }),
});

export function taskPayload(value: unknown) {
  const parsed = envelope.safeParse(value);
  if (parsed.success && !parsed.data.success)
    throw new Error('Request rejected');
  return parsed.success ? parsed.data.data : value;
}

function parseTask(value: unknown, column?: TaskStatus): Task | undefined {
  const parsed = taskRow.safeParse(value);
  if (!parsed.success) return;
  if (column && parsed.data.status && column !== parsed.data.status) return;
  const status = column ?? parsed.data.status;
  if (status) return reconcileTaskAssignee({ ...parsed.data, status });
}

export function decodeTask(value: unknown, id: number) {
  const task = parseTask(taskPayload(value));
  return task?.id === id ? task : undefined;
}

export type TaskCollection = { tasks: Task[]; incomplete: boolean };
export function decodeTasks(value: unknown, grouped: boolean): TaskCollection {
  const payload = taskPayload(value);
  const result: TaskCollection = { tasks: [], incomplete: false };
  const seen = new Set<number>();
  function add(row: unknown, column?: TaskStatus) {
    const task = parseTask(row, column);
    if (!task || seen.has(task.id)) {
      result.incomplete = true;
      return;
    }
    seen.add(task.id);
    result.tasks.push(task);
  }
  if (grouped) {
    const parsed = board.safeParse(payload);
    if (!parsed.success) return { ...result, incomplete: true };
    for (const key of Object.keys(columns) as (keyof typeof columns)[]) {
      for (const row of parsed.data[key]) add(row, columns[key]);
    }
  } else {
    const page = taskPage.safeParse(payload);
    const parsed = items.safeParse(
      Array.isArray(payload) ? { items: payload } : payload,
    );
    const rows = page.success ? page.data.data : parsed.data?.items;
    if (!rows) return { ...result, incomplete: true };
    for (const row of rows) add(row);
  }
  return result;
}
