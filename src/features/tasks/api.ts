import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { apiClient } from '@/shared/api/client';
import { mutationResult, resourceId } from '@/shared/api/resource';
import {
  decodeTask,
  decodeTaskAssignment,
  decodeTasks,
  reconcileTaskAssignee,
  reconcileTaskCollection,
  taskCreate,
  taskId,
  taskStatus,
  taskUpdate,
} from './model';
import type { Task, TaskCollection, TaskStatus } from './model';
import type { z } from 'zod';

export const taskInvalidations = [
  ['tasks'],
  ['projects'],
  ['teams'],
  ['dashboard'],
] as const;
export type TaskFilters = {
  project_id?: number;
  assigned_to?: number;
  due_date?: string;
  overdue?: 0 | 1;
  status?: TaskStatus;
  priority?: Task['priority'];
};

export async function readTasks(
  projectId?: number,
  filters?: TaskFilters,
  signal?: AbortSignal,
) {
  const { data, status } = await apiClient.get<unknown>(
    projectId
      ? '/api/v1/projects/' + taskId.parse(projectId) + '/tasks/kanban'
      : '/api/v1/tasks',
    { signal, params: projectId ? undefined : { per_page: 15, ...filters } },
  );
  if (status === 204) return { tasks: [], incomplete: false };
  return decodeTasks(data, !!projectId);
}

export function useTasks(projectId?: number, filters?: TaskFilters) {
  const key = projectId
    ? (['tasks', 'board', projectId] as const)
    : (['tasks', 'list', filters] as const);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) =>
      reconcileTaskCollection(
        await readTasks(projectId, filters, signal),
        client.getQueryData<TaskCollection>(key),
      ),
    retry: false,
  });
  const findCachedBoard = () =>
    client.getQueryCache().find({ queryKey: key, exact: true });
  const locked = useRef(false);
  const mutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: TaskStatus }) => {
      const result = await patchTaskStatus(id, status);
      if (result === 'unconfirmed') throw new UnconfirmedTaskChange();
    },
    onMutate: async ({ id, status }) => {
      const entry = findCachedBoard();
      await client.cancelQueries({ queryKey: key, exact: true });
      if (!entry || entry !== findCachedBoard())
        throw new Error('Task query was cleared before the update');
      const previous = client.getQueryData<TaskCollection>(key);
      if (previous)
        client.setQueryData<TaskCollection>(key, {
          ...previous,
          tasks: previous.tasks.flatMap((task) =>
            task.id !== id
              ? [task]
              : filters?.status && filters.status !== status
                ? []
                : [{ ...task, status }],
          ),
        });
      return { entry, previous };
    },
    onError: (_error, _move, snapshot) => {
      if (
        snapshot?.previous &&
        client.getQueryCache().get(snapshot.entry.queryHash) === snapshot.entry
      )
        client.setQueryData(snapshot.entry.queryKey, snapshot.previous);
    },
    onSettled: async (_data, _error, _move, snapshot) => {
      try {
        // Cache clearing on a session change detaches the original query.
        if (
          !snapshot ||
          client.getQueryCache().get(snapshot.entry.queryHash) !==
            snapshot.entry
        )
          return;
        await Promise.all(
          taskInvalidations.map((queryKey) =>
            client.invalidateQueries({ queryKey }),
          ),
        );
      } finally {
        locked.current = false;
      }
    },
  });
  return {
    query,
    mutation,
    move(task: Task, status: TaskStatus) {
      if (locked.current || task.status === status) return;
      locked.current = true;
      mutation.mutate({ id: task.id, status });
    },
  };
}

export function useTaskDetail(id: number) {
  const client = useQueryClient();
  const queryKey = ['tasks', 'detail', id] as const;
  return useQuery({
    queryKey,
    retry: false,
    queryFn: async ({ signal }) => {
      const { data, status } = await apiClient.get<unknown>(taskPath(id), {
        signal,
      });
      if (status === 204) return 'empty' as const;
      const task = decodeTask(data, id);
      const previous = client.getQueryData<Task | string>(queryKey);
      return task
        ? reconcileTaskAssignee(
            task,
            typeof previous === 'object' ? previous : undefined,
          )
        : ('unmapped' as const);
    },
  });
}

export class UnconfirmedTaskChange extends Error {}

function taskPath(id: number) {
  return '/api/v1/tasks/' + taskId.parse(id);
}

export async function createTask(input: z.input<typeof taskCreate>) {
  return mutationResult(
    await apiClient.post('/api/v1/tasks', taskCreate.parse(input)),
  );
}

export async function editTask(id: number, input: z.input<typeof taskUpdate>) {
  return mutationResult(
    await apiClient.put(taskPath(id), taskUpdate.parse(input)),
  );
}

export async function patchTaskStatus(id: number, status: TaskStatus) {
  return mutationResult(
    await apiClient.patch(taskPath(id) + '/status', {
      status: taskStatus.parse(status),
    }),
  );
}

export async function assignTask(id: number, assignee: unknown) {
  const assignedTo = resourceId.parse(assignee);
  const response = await apiClient.patch(taskPath(id) + '/assign', {
    assigned_to: assignedTo,
  });
  const result = mutationResult(response);
  const task =
    response.status >= 200 && response.status < 300
      ? decodeTaskAssignment(response.data, id, assignedTo)
      : undefined;
  return {
    result: task ? ('confirmed' as const) : result,
    task,
  };
}

export function useAssignTask() {
  const client = useQueryClient();
  return async (id: number, assignee: unknown) => {
    const entries = client.getQueryCache().findAll({ queryKey: ['tasks'] });
    const { result, task } = await assignTask(id, assignee);
    if (!task) return result;
    await Promise.all(
      entries
        .filter(
          (entry) => client.getQueryCache().get(entry.queryHash) === entry,
        )
        .map((entry) =>
          client.cancelQueries({ queryKey: entry.queryKey, exact: true }),
        ),
    );
    const applyAssignee = (row: Task): Task =>
      row.id === id
        ? { ...row, assigned_to: task.assigned_to, assignee: task.assignee }
        : row;
    for (const entry of entries) {
      if (client.getQueryCache().get(entry.queryHash) !== entry) continue;
      const [, kind, scope] = entry.queryKey;
      if (kind === 'detail' && scope === id)
        client.setQueryData<Task | string>(entry.queryKey, (row) =>
          typeof row === 'object' ? applyAssignee(row) : row,
        );
      if (kind === 'board' || kind === 'list')
        client.setQueryData<TaskCollection>(
          entry.queryKey,
          (collection) =>
            collection && {
              ...collection,
              tasks: collection.tasks.map(applyAssignee),
            },
        );
    }
    return result;
  };
}

export async function attachTaskFile(id: number, file: File) {
  const body = new FormData();
  body.append('task_id', String(taskId.parse(id)));
  body.append('file', file);
  return mutationResult(await apiClient.post('/api/v1/files', body));
}
