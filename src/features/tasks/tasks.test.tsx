import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { createTestQueryClient } from '@/test/createTestQueryClient';
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/shared/api/client';
import { AxiosError } from 'axios';
import { translations } from '@/shared/translations';
import {
  assignTask,
  attachTaskFile,
  createTask,
  editTask,
  readTasks,
  useTasks,
} from './api';
import {
  decodeTask,
  decodeTasks,
  reconcileTaskCollection,
  taskCreate,
} from './model';
import { TaskCreateDialog, TaskOperation } from './TaskForms';

const row = {
  id: 7,
  name: 'Review layout',
  priority: 'High',
  status: 'Pending',
} as const;
const board = { pending: [row], in_progress: [], in_review: [], completed: [] };

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
});

describe('task contracts', () => {
  it.each([
    [false, false],
    [true, false],
    [true, true],
  ])(
    'uses the authorized roster (already assigned: %s, backend denial: %s)',
    async (alreadyAssigned, denied) => {
      const current = alreadyAssigned
        ? {
            assigned_to: 9,
            assignee: {
              id: 9,
              name: 'Example current assignee',
              avatar_url: null,
            },
          }
        : { assigned_to: null };
      Object.defineProperties(HTMLDialogElement.prototype, {
        showModal: {
          configurable: true,
          value(this: HTMLDialogElement) {
            this.open = true;
          },
        },
        close: {
          configurable: true,
          value(this: HTMLDialogElement) {
            this.open = false;
          },
        },
      });
      const get = vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
        if (url === '/api/v1/tasks/7')
          return {
            status: 200,
            data: { success: true, data: { ...row, ...current } },
          };
        if (url !== '/api/v1/projects/42/teams')
          throw new Error('Unexpected lookup');
        return {
          status: 200,
          data: {
            success: true,
            data: [
              {
                id: 1,
                name: 'Example team',
                completion_percentage: 0,
                total_tasks: 0,
                completed_tasks: 0,
                members: [
                  {
                    id: 8,
                    name: 'Example assignee',
                    avatar_url: null,
                    role_in_team: 'Team Lead',
                    is_leader: false,
                    tasks_completed: 0,
                    tasks_total: 0,
                    tasks_ratio: '0/0',
                    progress_percentage: 0,
                  },
                ],
              },
            ],
          },
        };
      });
      const assigned = {
        id: row.id,
        priority: row.priority,
        status: row.status,
        project_id: 42,
        team_id: null,
        assigned_to: 8,
        assignee: {
          id: 8,
          name: 'Example assignee',
          avatar_url: null,
          job_title: null,
        },
      };
      const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({
        status: 200,
        data: { data: assigned },
      });
      if (denied) {
        patch.mockRejectedValue(
          Object.assign(new AxiosError('Forbidden'), {
            response: { status: 403 },
          }),
        );
      }
      const client = createTestQueryClient();
      const boardKey = ['tasks', 'board', 42];
      client.setQueryData(boardKey, {
        tasks: [{ ...row, assigned_to: null }],
        incomplete: false,
      });
      const invalidate = vi.spyOn(client, 'invalidateQueries');
      const onBack = vi.fn();
      render(
        <QueryClientProvider client={client}>
          <TaskOperation
            id={7}
            action="assign"
            projectId={42}
            onAssign={vi.fn()}
            onBack={onBack}
          />
        </QueryClientProvider>,
      );
      const selector = await screen.findByRole('combobox', {
        name: 'Select member',
      });
      fireEvent.focus(selector);
      const submit = screen.getByRole('button', {
        name: alreadyAssigned ? 'Reassign task' : 'Assign task',
      });
      expect(selector).toHaveValue(
        alreadyAssigned ? 'Example current assignee' : '',
      );
      expect(screen.getByText('Team Lead')).toBeVisible();
      expect(submit).toBeDisabled();
      fireEvent.click(screen.getByRole('option', { name: /Example assignee/ }));
      fireEvent.click(submit);
      fireEvent.click(submit);
      if (denied) {
        expect(await screen.findByRole('alert')).toBeVisible();
        expect(onBack).not.toHaveBeenCalled();
        expect(invalidate).not.toHaveBeenCalled();
        expect(patch).toHaveBeenCalledExactlyOnceWith(
          '/api/v1/tasks/7/assign',
          { assigned_to: 8 },
        );
        return;
      }
      await waitFor(() => expect(onBack).toHaveBeenCalledOnce());
      expect(patch).toHaveBeenCalledExactlyOnceWith('/api/v1/tasks/7/assign', {
        assigned_to: 8,
      });
      expect(get.mock.calls.map(([url]) => url)).not.toContain('/api/v1/users');
      const cached = decodeTasks(
        {
          pending: [{ ...row, assigned_to: 8 }],
          in_progress: [],
          in_review: [],
          completed: [],
        },
        true,
      );
      expect(
        reconcileTaskCollection(cached, client.getQueryData(boardKey)).tasks[0]
          .assignee,
      ).toEqual(assigned.assignee);
      expect(
        reconcileTaskCollection(
          {
            ...cached,
            tasks: [{ ...row, status: 'Pending', assigned_to: null }],
          },
          client.getQueryData(boardKey),
        ).tasks[0].assignee,
      ).toBeUndefined();
      for (const key of [
        'tasks',
        'projects',
        'teams',
        'dashboard',
        'notifications',
      ])
        expect(invalidate).toHaveBeenCalledWith({ queryKey: [key] });
    },
  );

  it('accepts an empty Laravel task page with nullable ranges', () => {
    expect(
      decodeTasks(
        {
          success: true,
          data: {
            data: [],
            meta: {
              current_page: 1,
              last_page: 1,
              per_page: 15,
              total: 0,
              from: null,
              to: null,
            },
          },
        },
        false,
      ),
    ).toEqual({ tasks: [], incomplete: false });
  });

  it('uses a nested identity when an authorized task read omits the redundant assignee ID', () => {
    const assignee = { id: 8, name: 'Example assignee', avatar_url: null };
    expect(decodeTask({ ...row, assignee }, row.id)).toMatchObject({
      assigned_to: 8,
      assignee,
    });
  });

  it.each([true, false])(
    'selects a member from the project roster and closes only after confirmed creation (%s)',
    async (confirmed) => {
      Object.defineProperties(HTMLDialogElement.prototype, {
        showModal: {
          configurable: true,
          value(this: HTMLDialogElement) {
            this.open = true;
          },
        },
        close: {
          configurable: true,
          value(this: HTMLDialogElement) {
            this.open = false;
          },
        },
      });
      const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
        status: 200,
        data: {
          success: true,
          data: [
            {
              id: 6,
              name: 'Example team',
              completion_percentage: 0,
              total_tasks: 0,
              completed_tasks: 0,
              members: [
                {
                  id: 8,
                  name: 'Example assignee',
                  avatar_url: null,
                  role_in_team: 'Member',
                  is_leader: false,
                  tasks_completed: 0,
                  tasks_total: 0,
                  tasks_ratio: '0/0',
                  progress_percentage: 0,
                },
              ],
            },
          ],
        },
      });
      const post = vi
        .spyOn(apiClient, 'post')
        .mockResolvedValue(
          confirmed
            ? { status: 201, data: { success: true } }
            : { status: 200, data: {} },
        );
      const onClose = vi.fn();
      render(
        <QueryClientProvider client={createTestQueryClient()}>
          <TaskCreateDialog projectId={42} status="Pending" onClose={onClose} />
        </QueryClientProvider>,
      );
      const assignee = await screen.findByRole('combobox', {
        name: 'Select member',
      });
      fireEvent.focus(assignee);
      fireEvent.click(screen.getByRole('option', { name: /Example assignee/ }));
      fireEvent.change(screen.getByLabelText('Task name'), {
        target: { value: 'Draft outline' },
      });
      fireEvent.change(screen.getByLabelText('Priority'), {
        target: { value: 'High' },
      });
      fireEvent.submit(screen.getByLabelText('Task name').closest('form')!);
      await waitFor(() =>
        expect(post).toHaveBeenCalledWith(
          '/api/v1/tasks',
          expect.objectContaining({
            project_id: 42,
            assigned_to: 8,
            name: 'Draft outline',
          }),
        ),
      );
      if (confirmed)
        await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
      else {
        await screen.findByText(translations.en.unconfirmed);
        expect(onClose).not.toHaveBeenCalled();
      }
      expect(get).toHaveBeenCalledWith(
        '/api/v1/projects/42/teams',
        expect.anything(),
      );
    },
  );
  it('validates documented dates, identities and enums', () => {
    const input = { name: ' Layout ', priority: 'High', project_id: '42' };
    expect(taskCreate.parse(input)).toEqual({
      name: 'Layout',
      priority: 'High',
      project_id: 42,
    });
    expect(
      taskCreate.safeParse({ ...input, due_date: '2026-02-30' }).success,
    ).toBe(false);
    expect(
      taskCreate.safeParse({ ...input, project_id: '0', status: 'Archived' })
        .success,
    ).toBe(false);
  });

  it('keeps known rows and distinguishes unsupported bodies from a genuinely empty set', () => {
    expect(
      decodeTasks(
        { ...board, in_review: [{ name: 'Missing identity' }] },
        true,
      ),
    ).toEqual({
      tasks: [row],
      incomplete: true,
    });
    expect(decodeTasks({ data: [], success: true }, false)).toEqual({
      tasks: [],
      incomplete: false,
    });
    expect(decodeTasks({ results: [] }, false)).toEqual({
      tasks: [],
      incomplete: true,
    });
    expect(() => decodeTasks({ data: [], success: false }, false)).toThrow(
      'Request rejected',
    );
    expect(decodeTask(row, 8)).toBeUndefined();
  });

  it('calls the documented board and list endpoints with only documented filters', async () => {
    const get = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValue({ status: 200, data: board });
    expect((await readTasks(42)).tasks).toEqual([row]);
    expect(get).toHaveBeenCalledWith('/api/v1/projects/42/tasks/kanban', {
      params: undefined,
      signal: undefined,
    });
    get.mockResolvedValueOnce({ status: 204 });
    await expect(
      readTasks(undefined, { assigned_to: 8, overdue: 0 }),
    ).resolves.toEqual({ tasks: [], incomplete: false });
    expect(get).toHaveBeenLastCalledWith('/api/v1/tasks', {
      params: { per_page: 15, assigned_to: 8, overdue: 0 },
      signal: undefined,
    });
  });

  it('sends create, edit, assignment and file payloads without undocumented fields', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ status: 201 });
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ status: 204 });
    const patch = vi
      .spyOn(apiClient, 'patch')
      .mockResolvedValue({ status: 200, data: {} });
    expect(
      await createTask({ name: 'Review', project_id: 42, priority: 'Low' }),
    ).toBe('confirmed');
    expect(post).toHaveBeenCalledWith('/api/v1/tasks', {
      name: 'Review',
      project_id: 42,
      priority: 'Low',
    });
    await editTask(7, { name: 'Review', priority: 'Low', status: 'In Review' });
    expect(put).toHaveBeenCalledWith('/api/v1/tasks/7', {
      name: 'Review',
      priority: 'Low',
      status: 'In Review',
    });
    expect(await assignTask(7, '8')).toEqual({
      result: 'unconfirmed',
      task: undefined,
    });
    expect(patch).toHaveBeenCalledWith('/api/v1/tasks/7/assign', {
      assigned_to: 8,
    });
    const file = new File(['fixture'], 'fixture.txt');
    await attachTaskFile(7, file);
    expect(post.mock.calls[1][0]).toBe('/api/v1/files');
    const body = post.mock.calls[1][1] as FormData;
    expect(body.get('task_id')).toBe('7');
    expect(body.get('file')).toBe(file);
  });

  it.each([true, false])(
    'moves optimistically and reconciles after the server result (%s)',
    async (confirmed) => {
      const client = createTestQueryClient({
        defaultOptions: { queries: { retry: false } },
      });
      const invalidate = vi.spyOn(client, 'invalidateQueries');
      const get = vi
        .spyOn(apiClient, 'get')
        .mockResolvedValue({ status: 200, data: board });
      let resolvePatch: (value: {
        status: number;
        data?: object;
      }) => void = () => {};
      const patch = vi.spyOn(apiClient, 'patch').mockImplementation(
        () =>
          new Promise((resolve) => {
            resolvePatch = resolve;
          }),
      );
      const { result, unmount } = renderHook(() => useTasks(42), {
        wrapper: ({ children }: { children: ReactNode }) => (
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        ),
      });
      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      act(() =>
        result.current.move(result.current.query.data!.tasks[0], 'Completed'),
      );
      await waitFor(() =>
        expect(result.current.query.data?.tasks[0].status).toBe('Completed'),
      );
      expect(patch).toHaveBeenCalledWith('/api/v1/tasks/7/status', {
        status: 'Completed',
      });
      if (confirmed)
        get.mockResolvedValue({
          status: 200,
          data: {
            ...board,
            pending: [],
            completed: [{ ...row, status: 'Completed' }],
          },
        });
      act(() =>
        resolvePatch(
          confirmed
            ? { status: 204 }
            : { status: 200, data: { success: false } },
        ),
      );
      await waitFor(() =>
        expect(result.current.mutation.isPending).toBe(false),
      );
      expect(result.current.mutation.isSuccess).toBe(confirmed);
      expect(result.current.query.data?.tasks[0].status).toBe(
        confirmed ? 'Completed' : 'Pending',
      );
      for (const key of ['tasks', 'projects', 'teams', 'dashboard'])
        expect(invalidate).toHaveBeenCalledWith({ queryKey: [key] });
      unmount();
      client.clear();
    },
  );

  it('preserves the task-specific Arabic and French labels', () => {
    expect(translations.ar.createTask).toBe(
      '\u0625\u0646\u0634\u0627\u0621 \u0645\u0647\u0645\u0629',
    );
    expect(translations.fr.moveTask).toBe('D\u00e9placer la t\u00e2che');
    expect(translations.en['In Review']).toBe('In Review');
  });

  it('does not restore a private task snapshot or invalidate queries after the session cache is cleared', async () => {
    const client = createTestQueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    vi.spyOn(apiClient, 'get').mockResolvedValue({ status: 200, data: board });
    let rejectWrite: (error: Error) => void = () => {};
    const patch = vi.spyOn(apiClient, 'patch').mockImplementation(
      () =>
        new Promise<never>((_resolve, reject) => {
          rejectWrite = reject;
        }),
    );
    const { result, unmount } = renderHook(() => useTasks(42), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });
    try {
      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      act(() =>
        result.current.move(result.current.query.data!.tasks[0], 'Completed'),
      );
      await waitFor(() => expect(patch).toHaveBeenCalledOnce());
      const mutation = client.getMutationCache().getAll()[0];
      unmount();
      act(() => client.clear());
      rejectWrite(new Error('Late write failure'));
      await waitFor(() => expect(mutation.state.status).toBe('error'));
      expect(client.getQueryData(['tasks', 'board', 42])).toBeUndefined();
      expect(invalidate).not.toHaveBeenCalled();
    } finally {
      rejectWrite(new Error('Test cleanup'));
      unmount();
    }
  });
});
