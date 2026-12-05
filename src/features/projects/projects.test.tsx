import '@testing-library/jest-dom/vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { createTestQueryClient } from '@/test/createTestQueryClient';
import { AxiosError } from 'axios';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { fetchDashboard } from '@/features/dashboard/api';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { AssistantDraftProvider } from '@/features/assistant/draft';
import { uploadProjectFile, maxUploadBytes } from '@/features/files/api';
import { assignTeam, createTeam } from '@/features/teams/api';
import { canAccess } from '@/features/authorization/policy';
import {
  createProject,
  decodeProjectOverview,
  decodeProjectPage,
  findProjectSummary,
  projectInput,
  updateProject,
} from './api';
import { ProjectPicker } from './ProjectPicker';
import { Projects } from './Projects';
import { ProjectDetail } from './ProjectDetail';
import { SessionContext } from '@/features/auth/session-context';
import { apiClient } from '@/shared/api/client';
import { resourceId } from '@/shared/api/resource';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
});

it('rejects unsafe identifiers and inverted project dates', () => {
  expect(resourceId.safeParse('1/../../1').success).toBe(false);
  expect(resourceId.safeParse('999999999999999999999').success).toBe(false);
  expect(resourceId.parse('42')).toBe(42);
  expect(
    projectInput.safeParse({
      name: 'Test',
      priority: 'High',
      start_date: '2026-11-25',
      deadline: '2026-11-24',
    }).success,
  ).toBe(false);
});

const sample = {
  id: 45,
  name: 'Sample Project',
  description: 'Sample description',
  start_date: '2026-11-24',
  deadline: '2026-11-27',
  status: 'In Progress',
  priority: 'Medium',
  progress_percentage: 0,
  files_count: 0,
  teams: [],
  created_at: '2026-11-26T01:56:02+00:00',
};

function renderProjectDetail(client: QueryClient, role = 'Team Member') {
  return render(
    <QueryClientProvider client={client}>
      <SessionContext.Provider
        value={{
          status: 'authenticated',
          profile: {
            user: {
              id: 7,
              name: 'Example User',
              email: 'example@example.test',
              avatar_url: null,
              roles: [role],
              permissions: [],
              status: 'active',
            },
            stats: null,
            recent_activities: [],
            teams: [],
            projects: [],
          },
          signIn: vi.fn(),
          signUp: vi.fn(),
          signOut: vi.fn(),
          retry: vi.fn(),
        }}
      >
        <MemoryRouter initialEntries={['/projects/45']}>
          <Routes>
            <Route path="/projects/:projectId" element={<ProjectDetail />} />
          </Routes>
        </MemoryRouter>
      </SessionContext.Provider>
    </QueryClientProvider>,
  );
}

it('finds a verified project on a later authorized page without a cached list', async () => {
  const get = vi
    .spyOn(apiClient, 'get')
    .mockResolvedValueOnce(response([{ ...sample, id: 46 }], 1, 2))
    .mockResolvedValueOnce(response([sample], 2, 2));
  const signal = new AbortController().signal;
  await expect(findProjectSummary(sample.id, signal)).resolves.toMatchObject({
    id: sample.id,
  });
  for (const page of [1, 2])
    expect(get).toHaveBeenNthCalledWith(
      page,
      '/api/v1/projects',
      expect.objectContaining({ params: expect.objectContaining({ page }) }),
    );
  expect(get.mock.calls.every(([, config]) => config?.signal === signal)).toBe(
    true,
  );
});

it('searches verified project names and submits their IDs without a manual ID field', async () => {
  const fixture = response([
    sample,
    { ...sample, id: 46, start_date: '2026-11-25' },
  ]);
  const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
    ...fixture,
    data: {
      ...fixture.data,
      data: {
        ...fixture.data.data,
        data: [...fixture.data.data.data, { id: 47 }],
      },
    },
  });
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <form aria-label="Task">
        <ProjectPicker required />
      </form>
    </QueryClientProvider>,
  );
  const search = screen.getByRole('combobox', { name: 'Project name' });
  fireEvent.change(search, { target: { value: 'Sample' } });
  await screen.findByRole('option', { name: /Sample Project.*Nov 24/ });
  expect(
    screen.getByRole('option', { name: /Sample Project.*Nov 25/ }),
  ).toBeInTheDocument();
  expect(screen.getAllByRole('option')).toHaveLength(2);
  expect(search).toHaveAttribute('placeholder', 'Select project');
  fireEvent.keyDown(search, { key: 'ArrowDown' });
  fireEvent.keyDown(search, { key: 'Enter' });
  expect(
    new FormData(
      screen.getByRole<HTMLFormElement>('form', { name: 'Task' }),
    ).get('project_id'),
  ).toBe('45');
  expect(get).toHaveBeenCalledWith(
    '/api/v1/projects',
    expect.objectContaining({
      params: expect.objectContaining({ search: 'Sample' }),
    }),
  );
});

function response(rows = [sample], current = 1, last = 1) {
  return {
    status: 200,
    data: {
      success: true,
      message: 'Projects retrieved successfully.',
      data: {
        data: rows,
        links: { first: '/ignored', last: '/ignored', prev: null, next: null },
        meta: {
          current_page: current,
          last_page: last,
          per_page: 15,
          from: 1,
          to: rows.length,
          total: last === 1 ? rows.length : 16,
        },
      },
    },
  };
}

function renderProjects(role = 'Team Member', path = '/projects') {
  const client = createTestQueryClient();
  return render(
    <QueryClientProvider client={client}>
      <SessionContext
        value={{
          status: 'authenticated',
          profile: {
            user: {
              id: 7,
              name: 'Example Operator',
              email: 'operator@example.test',
              avatar_url: null,
              roles: [role],
              permissions: [],
              status: 'active',
            },
            stats: null,
            recent_activities: [],
            teams: [],
            projects: [],
          },
          signIn: vi.fn(),
          signUp: vi.fn(),
          signOut: vi.fn(),
          retry: vi.fn(),
        }}
      >
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/projects" element={<Projects />} />
            <Route
              path="/projects/:projectId"
              element={<h1>Project details</h1>}
            />
          </Routes>
        </MemoryRouter>
      </SessionContext>
    </QueryClientProvider>,
  );
}

it('uses a verified cached project to populate the workspace without exposing unverified analytics', async () => {
  const client = createTestQueryClient();
  client.setQueryData(
    ['projects', 'list', { page: 2, search: '', status: '', priority: '' }],
    decodeProjectPage(response().data),
  );
  const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
    status: 200,
    data: { success: true, data: { stats: { unknown: 73 } } },
  });
  renderProjectDetail(client);
  expect(
    await screen.findByRole('heading', { name: sample.name }),
  ).toBeInTheDocument();
  expect(screen.getByText(sample.description)).toBeInTheDocument();
  expect(
    screen.getAllByRole('progressbar').map((el) => el.getAttribute('value')),
  ).toEqual(['0', '0']);
  expect(
    screen.queryByText('Response fields are awaiting verification.'),
  ).toBeNull();
  expect(get).toHaveBeenCalledTimes(1);
  expect(get).toHaveBeenCalledWith(
    '/api/v1/projects/45/overview',
    expect.anything(),
  );
});

it('uses a matching list result on direct entry and suppresses the summary if overview is denied', async () => {
  const denial = Object.assign(new AxiosError('Denied'), {
    response: { status: 403 },
  });
  const get = vi.spyOn(apiClient, 'get').mockImplementation(async (path) => {
    if (path === '/api/v1/projects') return response();
    throw denial;
  });
  renderProjectDetail(createTestQueryClient());
  expect(await screen.findByText('Access denied.')).toBeInTheDocument();
  expect(screen.queryByText(sample.name)).toBeNull();
  expect(get).toHaveBeenCalledWith('/api/v1/projects', expect.anything());
});

it('renders the authorized overview identity and progress without a project list match', async () => {
  const payload = {
    success: true,
    data: {
      id: 45,
      name: 'Overview-only project',
      description: 'Details from overview',
      status: 'In Progress',
      priority: 'High',
      progress_percentage: 43,
      updated_at: '2026-11-26T01:56:02+00:00',
      chart: { undocumented: [] },
    },
  };
  expect(() => decodeProjectOverview(payload, 46)).toThrow(
    'Unexpected project identity',
  );
  vi.spyOn(apiClient, 'get').mockImplementation(async (url) =>
    url === '/api/v1/projects/45/overview'
      ? { status: 200, data: payload }
      : response([]),
  );
  renderProjectDetail(createTestQueryClient());
  expect(
    await screen.findByRole('heading', { name: 'Overview-only project' }),
  ).toBeVisible();
  expect(screen.getByText('Details from overview')).toBeVisible();
  expect(
    screen
      .getAllByRole('progressbar')
      .every((meter) => meter.getAttribute('value') === '43'),
  ).toBe(true);
  expect(screen.queryByText('undocumented')).toBeNull();
});

it('rejects a response for a different list page instead of caching its rows', async () => {
  vi.spyOn(apiClient, 'get').mockResolvedValue(response([sample], 1, 2));
  renderProjects('Team Member', '/projects?page=2');
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(screen.queryByText(sample.name)).toBeNull();
});

it('renders overdue dates, zero task statistics and all twelve verified chart points', async () => {
  const payload = {
    success: true,
    data: {
      ...sample,
      due_date_indicator: {
        start_date: '2026-11-24',
        deadline: '2026-11-27',
        total_days: 3,
        days_remaining: -4,
        is_overdue: true,
      },
      tasks_statistics: {
        total: 0,
        pending: 0,
        in_progress: 0,
        in_review: 0,
        completed: 0,
        completion_rate: 0,
        pending_percentage: 0,
        in_progress_percentage: 0,
        in_review_percentage: 0,
        completed_percentage: 0,
      },
      counts: {
        files: 1,
        meetings: 1,
        messages: 3,
        teams: 1,
        direct_members: 2,
      },
      chart: {
        period: 'year',
        year: 2026,
        group_by: 'month',
        data: [
          'Jan',
          'Feb',
          'Mar',
          'Apr',
          'May',
          'Jun',
          'Jul',
          'Aug',
          'Sep',
          'Oct',
          'Nov',
          'Dec',
        ].map((month, index) => ({
          month,
          month_number: index + 1,
          year: 2026,
          label: month + ' 2026',
          created_tasks: 0,
          completed_tasks: 0,
          progress_percentage: 0,
          is_future: index === 11,
        })),
      },
    },
  };
  vi.spyOn(apiClient, 'get').mockImplementation(async (url) =>
    url === '/api/v1/projects/45/overview'
      ? { status: 200, data: payload }
      : response([]),
  );
  renderProjectDetail(createTestQueryClient());
  expect(await screen.findByText('Overdue')).toBeVisible();
  expect(screen.getByText('-4')).toBeVisible();
  expect(screen.getByText('Nov 27, 2026')).toHaveAttribute(
    'datetime',
    '2026-11-27',
  );
  expect(
    screen.getByText('Direct members').nextElementSibling,
  ).toHaveTextContent('2');
  expect(
    screen.getByText('Completion Rate').nextElementSibling,
  ).toHaveTextContent('0%');
  const chart = screen.getByRole('img', {
    name: /Created tasks: January 2026 0.*December 2026 0 \(Future period\)/,
  });
  expect(
    chart.querySelectorAll(
      'path[stroke-linecap="round"][vector-effect="non-scaling-stroke"]',
    ),
  ).toHaveLength(12);
  fireEvent.change(screen.getByRole('combobox', { name: 'Metric' }), {
    target: { value: 'progress_percentage' },
  });
  expect(
    screen.getByRole('img', { name: /Progress: January 2026 0%/i }),
  ).toBeVisible();
});

it('refetches an invalidated project summary even when a list snapshot is available', async () => {
  const client = createTestQueryClient();
  const key = ['projects', 45, 'summary'];
  client.setQueryData(key, sample);
  client.setQueryData(
    ['projects', 'list', { page: 1, search: '', status: '', priority: '' }],
    decodeProjectPage(response().data),
  );
  await client.invalidateQueries({ queryKey: key });
  vi.spyOn(apiClient, 'get').mockImplementation(async (path) =>
    path === '/api/v1/projects'
      ? response([{ ...sample, name: 'Updated project' }])
      : { status: 204 },
  );
  renderProjectDetail(client);
  expect(
    await screen.findByRole('heading', { name: 'Updated project' }),
  ).toBeInTheDocument();
});

it('creates teams only with validated documented fields and recognizes the documented role policy', async () => {
  expect(canAccess('createTeam', ['Administrator'])).toBe(true);
  expect(canAccess('createTeam', ['Project Manager'])).toBe(true);
  expect(canAccess('createTeam', ['Team Member', 'Team Lead'])).toBe(false);
  const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ status: 201 });
  await expect(
    createTeam({ name: ' ', description: 'Example' }),
  ).rejects.toThrow();
  expect(post).not.toHaveBeenCalled();
  await expect(
    createTeam({ name: ' Example Team ', description: 'Build together' }),
  ).resolves.toBe('confirmed');
  expect(post).toHaveBeenCalledWith('/api/v1/teams', {
    name: 'Example Team',
    description: 'Build together',
  });
});

it('decodes the nested Laravel page and preserves zeros and date-only values', () => {
  const page = decodeProjectPage(response().data);
  expect(page.data[0]).toMatchObject({
    progress_percentage: 0,
    files_count: 0,
    teams: [],
    start_date: '2026-11-24',
  });
  expect(page.meta).toMatchObject({ current_page: 1, last_page: 1, total: 1 });
  expect(() => decodeProjectPage({ success: true, data: [sample] })).toThrow();
});

it('renders project rows and follows server pagination and detail routes', async () => {
  const get = vi
    .spyOn(apiClient, 'get')
    .mockResolvedValueOnce(response([sample], 1, 2))
    .mockResolvedValueOnce(
      response([{ ...sample, id: 46, name: 'Next Project' }], 2, 2),
    );
  renderProjects('Team Member', '/projects?search=Sample');
  const row = (await screen.findByRole('link', { name: sample.name })).closest(
    'tr',
  )!;
  expect(within(row).getByText('Nov 24, 2026')).toBeInTheDocument();
  expect(within(row).getByText('Nov 27, 2026')).toBeInTheDocument();
  expect(within(row).getByText('0%')).toBeInTheDocument();
  expect(within(row).getByText('0 Files')).toBeVisible();
  expect(within(row).getByLabelText('Teams: 0')).toHaveTextContent('0');
  expect(within(row).getByText('Medium')).toBeInTheDocument();
  expect(within(row).getByText('In Progress')).toBeInTheDocument();
  expect(screen.queryByLabelText('Project ID')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Add Project' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  const link = await screen.findByRole('link', { name: 'Next Project' });
  expect(link).toHaveAttribute('href', '/projects/46');
  expect(get).toHaveBeenCalledWith(
    '/api/v1/projects',
    expect.objectContaining({
      params: expect.objectContaining({ page: 2, search: 'Sample' }),
    }),
  );
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled();
  fireEvent.click(within(link.closest('tr')!).getByText('Medium'));
  expect(
    screen.getByRole('heading', { name: 'Project details' }),
  ).toBeInTheDocument();
});

it('uses friendly feedback for empty and invalid project responses', async () => {
  const get = vi.spyOn(apiClient, 'get').mockResolvedValueOnce(response([]));
  const view = renderProjects();
  expect(await screen.findByText('No entries to display.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  view.unmount();
  get.mockResolvedValueOnce({ status: 200, data: { success: true, data: {} } });
  renderProjects();
  expect(
    await screen.findByText('The request could not be loaded.'),
  ).toBeInTheDocument();
  expect(
    screen.queryByText('Response fields are awaiting verification.'),
  ).toBeNull();
  expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
});

it('refetches the active project list after a Project Manager creates a project', async () => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = true;
    },
  });
  const get = vi
    .spyOn(apiClient, 'get')
    .mockResolvedValueOnce(response([]))
    .mockResolvedValueOnce(response());
  const post = vi
    .spyOn(apiClient, 'post')
    .mockResolvedValue({ status: 201, data: { success: true } });
  renderProjects('Project Manager');
  await screen.findByText('No entries to display.');
  fireEvent.click(screen.getByRole('button', { name: 'Add Project' }));
  const dialog = screen.getByRole('dialog', { name: 'Add Project' });
  fireEvent.change(within(dialog).getByLabelText('Project name'), {
    target: { value: sample.name },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Add Project' }));
  expect(
    await screen.findByRole('link', { name: sample.name }),
  ).toBeInTheDocument();
  expect(post).toHaveBeenCalledOnce();
  expect(get).toHaveBeenCalledTimes(2);
});

it('sends documented create and assignment bodies while refusing unconfirmed success', async () => {
  const post = vi
    .spyOn(apiClient, 'post')
    .mockResolvedValueOnce({ status: 200, data: {} })
    .mockResolvedValueOnce({ status: 204, data: '' });
  expect(await createProject({ name: ' Sample ', priority: 'High' })).toBe(
    'unconfirmed',
  );
  expect(await assignTeam(42, 3)).toBe('confirmed');
  expect(post.mock.calls).toEqual([
    ['/api/v1/projects', { name: 'Sample', priority: 'High' }],
    ['/api/v1/projects/42/teams', { team_ids: [3] }],
  ]);
});

it('builds documented multipart data without attempting oversized uploads', async () => {
  const post = vi
    .spyOn(apiClient, 'post')
    .mockResolvedValue({ status: 201, data: {} });
  const file = new File(['example'], 'sample.txt', { type: 'text/plain' });
  await uploadProjectFile(42, file, 'Example');
  const data = post.mock.calls[0][1] as FormData;
  expect(post.mock.calls[0][0]).toBe('/api/v1/files');
  expect(data.get('project_id')).toBe('42');
  expect(data.get('file')).toBe(file);
  expect(data.get('name')).toBe('Example');
  const oversized = new File(['x'], 'oversized.txt');
  Object.defineProperty(oversized, 'size', { value: maxUploadBytes + 1 });
  await expect(uploadProjectFile(42, oversized, '')).rejects.toThrow();
  expect(post).toHaveBeenCalledOnce();
});

it('shows verified historical zero alongside a distinct future point', async () => {
  const items = { items: [], pagination: {} };
  vi.spyOn(apiClient, 'get').mockResolvedValue({
    status: 200,
    data: {
      success: true,
      data: {
        overview: { projects: 0, tasks: 0, meetings: 0, teams: 0 },
        project_overview: {
          period: 'Year',
          year: 2026,
          from: null,
          to: null,
          group_by: 'month',
          data: [
            {
              label: 'Nov',
              month: 'November',
              month_number: 11,
              year: 2026,
              is_future: false,
              projects: 0,
              created_tasks: 2,
              completed_tasks: 0,
            },
            {
              label: 'Dec',
              month: 'December',
              month_number: 12,
              year: 2026,
              is_future: true,
              projects: 0,
              created_tasks: 0,
              completed_tasks: 0,
            },
          ],
        },
        active_projects: items,
        tasks: items,
        teams: items,
        recent_files: items,
        recent_activity: items,
        upcoming_meetings: { items: [] },
      },
    },
  });
  const data = await fetchDashboard(new AbortController().signal);
  render(
    <MemoryRouter>
      <AssistantDraftProvider>
        <DashboardView state={data} />
      </AssistantDraftProvider>
    </MemoryRouter>,
  );
  expect(
    screen.getByRole('img', {
      name: /November 2026 0, December 2026 0 \(Future period\)/,
    }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'December 2026 0 (Future period)' }),
  ).toBeInTheDocument();
});

it('validates project update identifiers and documented fields before transport', async () => {
  const put = vi.spyOn(apiClient, 'put');
  await expect(
    updateProject(0, { name: 'X', priority: 'High', status: 'Planning' }),
  ).rejects.toThrow();
  await expect(
    updateProject(45, { name: 'X', priority: 'Urgent', status: 'Planning' }),
  ).rejects.toThrow();
  expect(put).not.toHaveBeenCalled();
});

it.each(['Administrator', 'Project Manager'])(
  'refreshes project identity after an edit by %s and coalesces duplicate submissions',
  async (role) => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true;
      },
    });
    let saved = false;
    const get = vi
      .spyOn(apiClient, 'get')
      .mockImplementation(async (path) =>
        path.endsWith('/overview')
          ? { status: 204 }
          : response([
              { ...sample, name: saved ? 'Updated project' : sample.name },
            ]),
      );
    const put = vi.spyOn(apiClient, 'put').mockImplementation(async () => {
      saved = true;
      return { status: 200, data: { success: true } };
    });
    renderProjectDetail(createTestQueryClient(), role);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Edit project' }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Edit project' });
    fireEvent.change(within(dialog).getByLabelText('Project name'), {
      target: { value: 'Updated project' },
    });
    const form = dialog.querySelector('form')!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(
      await screen.findByRole('heading', { name: 'Updated project' }),
    ).toBeVisible();
    expect(put).toHaveBeenCalledExactlyOnceWith('/api/v1/projects/45', {
      name: 'Updated project',
      priority: sample.priority,
      status: sample.status,
    });
    expect(
      get.mock.calls.filter(([path]) => path === '/api/v1/projects'),
    ).toHaveLength(2);
  },
);

it('does not offer project editing to a Team Member', async () => {
  vi.spyOn(apiClient, 'get').mockImplementation(async (path) =>
    path.endsWith('/overview') ? { status: 204 } : response(),
  );
  renderProjectDetail(createTestQueryClient());
  await screen.findByRole('heading', { name: sample.name });
  expect(screen.queryByRole('button', { name: 'Edit project' })).toBeNull();
});
