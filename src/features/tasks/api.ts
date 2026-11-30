import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { apiClient } from '@/shared/api/client';
import { mutationResult, resourceId } from '@/shared/api/resource';
import {
  decodeTask,
  decodeTasks,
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
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => readTasks(projectId, filters, signal),
    retry: false,
  });
  const client = useQueryClient();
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
  return useQuery({
    queryKey: ['tasks', 'detail', id],
    retry: false,
    queryFn: async ({ signal }) => {
      const { data, status } = await apiClient.get<unknown>(taskPath(id), {
        signal,
      });
      return status === 204
        ? ('empty' as const)
        : (decodeTask(data, id) ?? ('unmapped' as const));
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
  return mutationResult(
    await apiClient.patch(taskPath(id) + '/assign', {
      assigned_to: resourceId.parse(assignee),
    }),
  );
}

export async function attachTaskFile(id: number, file: File) {
  const body = new FormData();
  body.append('task_id', String(taskId.parse(id)));
  body.append('file', file);
  return mutationResult(await apiClient.post('/api/v1/files', body));
}
