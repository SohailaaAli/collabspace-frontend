import '@testing-library/jest-dom/vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { fetchDashboard } from '@/features/dashboard/api';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { uploadProjectFile, maxUploadBytes } from '@/features/files/api';
import { assignTeam } from '@/features/teams/api';
import { createProject, decodeProjectPage, projectInput } from './api';
import { Projects } from './Projects';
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
  const client = new QueryClient();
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
  expect(within(row).getAllByText('0')).toHaveLength(2);
  expect(within(row).getByText('Medium')).toBeInTheDocument();
  expect(within(row).getByText('In Progress')).toBeInTheDocument();
  expect(screen.queryByLabelText('Project ID')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Add Project' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  const link = await screen.findByRole('link', { name: 'Next Project' });
  expect(link).toHaveAttribute('href', '/projects/46');
  expect(get).toHaveBeenLastCalledWith(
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
  fireEvent.click(within(dialog).getByRole('button', { name: 'Continue' }));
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
      <DashboardView state={data} />
    </MemoryRouter>,
  );
  expect(
    screen.getByRole('img', { name: /Nov 0, Dec 0 \(Future period\)/ }),
  ).toBeInTheDocument();
  expect(screen.getByText('Dec')).toHaveAttribute('title', 'Future period');
});
