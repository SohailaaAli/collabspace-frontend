import { setLocale } from '@/shared/locale';
import '@testing-library/jest-dom/vitest';
import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { AxiosError } from 'axios';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { dashboardExample } from '@/dev/DashboardPreview';
import { SessionContext } from '@/features/auth/session-context';
import { AuthenticatedLayout } from '@/layouts/AuthenticatedLayout';
import { DashboardPage } from '@/pages/DashboardPage';
import { WorkspaceDestinationPage } from '@/pages/WorkspaceDestinationPage';
import { apiClient, startupRequestTimeoutMs } from '@/shared/api/client';
import { DashboardView } from './DashboardView';
import { AssistantDraftProvider } from '@/features/assistant/draft';

let queryClient: QueryClient;

beforeEach(() => {
  queryClient = new QueryClient();
  const prototype = HTMLDialogElement.prototype;
  Object.defineProperties(prototype, {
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
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
});

function renderDashboard() {
  return render(
    <QueryClientProvider client={queryClient}>
      <SessionContext
        value={{
          status: 'authenticated',
          signIn: vi.fn(),
          signUp: vi.fn(),
          signOut: vi.fn(),
          retry: vi.fn(),
        }}
      >
        <MemoryRouter>
          <AssistantDraftProvider>
            <DashboardPage />
          </AssistantDraftProvider>
        </MemoryRouter>
      </SessionContext>
    </QueryClientProvider>,
  );
}

it('requests the documented endpoint, shows loading, and withholds unknown payloads', async () => {
  let resolveResponse!: (response: { status: number; data: unknown }) => void;
  const get = vi.spyOn(apiClient, 'get').mockImplementation(
    () =>
      new Promise((resolve) => {
        resolveResponse = resolve;
      }),
  );
  renderDashboard();
  expect(screen.getByRole('status')).toHaveTextContent('Loading dashboard');
  expect(get).toHaveBeenCalledWith('/api/v1/dashboard', {
    signal: expect.any(AbortSignal),
    timeout: startupRequestTimeoutMs,
  });
  resolveResponse({ status: 200, data: { arbitrary: 'unverified' } });
  expect(
    await screen.findByText('Dashboard data is temporarily unavailable.'),
  ).toBeInTheDocument();
  expect(screen.queryByText('unverified')).toBeNull();
});

it('shows a retryable dashboard error when React Query starts offline', async () => {
  const online = onlineManager.isOnline();
  onlineManager.setOnline(false);
  const get = vi
    .spyOn(apiClient, 'get')
    .mockRejectedValue(new AxiosError('Offline', AxiosError.ERR_NETWORK));
  try {
    renderDashboard();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'could not be loaded',
    );
    expect(
      screen.getByRole('button', { name: 'Retry dashboard' }),
    ).toBeVisible();
    expect(get).toHaveBeenCalledOnce();
  } finally {
    onlineManager.setOnline(online);
  }
});

it('renders verified dashboard rows without turning nullable task counts into zeroes', async () => {
  vi.spyOn(apiClient, 'get').mockResolvedValue({
    status: 200,
    data: {
      success: true,
      data: {
        overview: { projects: 1 },
        active_projects: {
          items: [
            {
              id: 45,
              name: 'Example project',
              progress: 0,
              tasks_total: null,
              tasks_completed: null,
            },
            {
              id: 46,
              name: 'Invalid row',
              progress: -1,
              tasks_total: 0,
              tasks_completed: 0,
            },
          ],
        },
        teams: {
          items: [
            {
              id: 8,
              name: 'Example team',
              description: null,
              members_count: 0,
              projects_count: 1,
            },
          ],
        },
        recent_files: {
          items: [
            {
              id: 71,
              name: 'Example.pdf',
              mime_type: 'application/pdf',
              file_size_formatted: '1 KB',
              download_url: 'https://example.test/private',
              uploaded_by: { id: 7, name: 'Example uploader' },
              project: { id: 45, name: 'Example project' },
              created_at: '2026-11-26T01:56:02+00:00',
            },
          ],
        },
        project_overview: {
          period: 'year',
          year: 2026,
          data: [
            {
              label: 'Feb',
              month_number: 2,
              year: 2026,
              projects: 1,
              created_tasks: 0,
              completed_tasks: 0,
              is_future: false,
            },
            {
              label: 'Jan',
              month_number: 1,
              year: 2026,
              projects: 0,
              created_tasks: 0,
              completed_tasks: 0,
              is_future: false,
            },
          ],
        },
      },
    },
  });
  renderDashboard();
  expect(
    await screen.findByRole('link', { name: 'Example project' }),
  ).toHaveAttribute('href', '/projects/45');
  expect(screen.getByRole('link', { name: 'Example.pdf' })).toHaveAttribute(
    'href',
    '/files#file-71',
  );
  expect(
    screen
      .getByRole('link', { name: 'Example.pdf' })
      .closest('li')
      ?.querySelector('[data-file-type="pdf"][data-compact="true"]'),
  ).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Example team' })).toHaveAttribute(
    'href',
    '/teams?search=Example%20team',
  );
  expect(
    screen.getByRole('progressbar', { name: /Example project/ }),
  ).toHaveAttribute('value', '0');
  expect(screen.queryByText('0/0')).toBeNull();
  expect(screen.queryByText('Invalid row')).toBeNull();
  expect(screen.getByText('Some items could not be displayed.')).toBeVisible();
  const chart = screen.getByRole('img', {
    name: /January 2026 0, February 2026 1/,
  });
  const point = screen.getByRole('button', { name: 'January 2026 0' });
  fireEvent.focus(point);
  expect(screen.getByText('January 2026 0')).toBeVisible();
  fireEvent.keyDown(point, { key: 'Escape' });
  expect(screen.queryByText('January 2026 0')).toBeNull();
  expect(
    [...chart.querySelectorAll('path[stroke-linecap="round"]')].map((dot) => {
      expect(dot).toHaveAttribute('vector-effect', 'non-scaling-stroke');
      return dot.getAttribute('d')?.split(' ')[1];
    }),
  ).toEqual(['25', '75']);
  expect(screen.queryByText('0.2')).toBeNull();
});

it('renders populated task and activity collections from the Dashboard contract', async () => {
  const user = { id: 7, name: 'Example actor', avatar_url: null };
  const pagination = { current_page: 1, per_page: 15, total: 4 };
  const createdAt = '2026-12-01T01:29:42+00:00';
  vi.spyOn(apiClient, 'get').mockResolvedValue({
    status: 200,
    data: {
      success: true,
      data: {
        tasks: {
          pagination: { ...pagination, total: 1 },
          items: [
            {
              id: 420,
              name: 'Example authentication task',
              priority: 'high',
              status: 'pending',
              status_label: 'Pending',
              due_date: '2026-12-05',
              project: { id: 45, name: 'Example workspace project' },
              assignee: null,
            },
          ],
        },
        recent_activity: {
          pagination,
          items: [
            ['task', 'created'],
            ['auth', 'signed_in'],
            ['project', 'updated'],
            ['chat', 'sent'],
          ].map(([category, action], index) => ({
            id: index + 1,
            category,
            action,
            description: `Example ${category} activity`,
            user,
            created_at: createdAt,
          })),
        },
      },
    },
  });

  renderDashboard();
  const tasks = await screen.findByRole('region', { name: 'Tasks' });
  expect(within(tasks).getByText('Example authentication task')).toBeVisible();
  expect(within(tasks).getByText('Example workspace project')).toBeVisible();
  expect(within(tasks).getByText('High')).toHaveAttribute(
    'data-tone',
    'danger',
  );
  expect(within(tasks).getByText('To-do')).toBeVisible();
  expect(tasks.querySelector('time')).toHaveAttribute('datetime', '2026-12-05');
  expect(
    within(tasks).getByRole('link', { name: /View all/i }),
  ).toHaveAttribute('href', '/tasks');
  const taskBody = within(tasks).getByRole('group', { name: 'Tasks' });
  expect(taskBody).toHaveAttribute('tabindex', '0');
  expect(
    within(taskBody).getByText('Example authentication task'),
  ).toBeVisible();
  expect(
    within(taskBody).queryByRole('link', { name: /View all/i }),
  ).toBeNull();
  const activity = screen.getByRole('region', { name: 'Recent activity' });
  expect(within(activity).getAllByText('Example actor')).toHaveLength(4);
  for (const category of ['task', 'auth', 'project', 'chat']) {
    expect(
      within(activity).getByText(`Example ${category} activity`),
    ).toBeVisible();
  }
  expect(activity.querySelector('time')).toHaveAttribute('datetime', createdAt);
  expect(screen.queryByText('Some items could not be displayed.')).toBeNull();
});

it('retains every verified row inside the independent scroll body and leaves unknown upcoming items unmapped', async () => {
  const items = Array.from({ length: 15 }, (_, index) => ({
    id: index + 1,
    name: `Example team ${index + 1}`,
    description: null,
    members_count: index,
    projects_count: 1,
  }));
  vi.spyOn(apiClient, 'get').mockResolvedValue({
    status: 200,
    data: {
      success: true,
      data: { teams: { items }, upcoming_meetings: { items: [{}] } },
    },
  });
  renderDashboard();
  const teams = await screen.findByRole('region', { name: 'Teams' });
  const body = within(teams).getByRole('group', { name: 'Teams' });
  expect(within(body).getAllByRole('listitem')).toHaveLength(15);
  expect(within(body).getByText('Example team 15')).toBeInTheDocument();
  expect(within(body).queryByRole('link', { name: /View all/i })).toBeNull();
  expect(
    await screen.findByText('Some items could not be displayed.'),
  ).toBeVisible();
});

it('renders live Dashboard meetings that use date and an empty participants array', async () => {
  const item = {
    id: 137,
    title: 'UI/UX',
    date: '2026-12-02',
    start_time: '10:00:00',
    end_time: '12:00:00',
    meeting_link: 'https://meet.google.com/example',
    project: { id: 45, name: 'Frontend' },
    creator: { id: 121, name: 'Test User' },
    participants: [],
  };
  const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
    status: 200,
    data: {
      success: true,
      data: { upcoming_meetings: { items: [item] } },
    },
  });
  renderDashboard();
  const title = await screen.findByText(item.title);
  const card = title.closest('li')!;
  expect(within(card).getByText('Frontend')).toBeVisible();
  expect(card.querySelector('time')).toHaveAttribute('datetime', item.date);
  expect(
    within(card).getByRole('link', { name: 'Join meeting' }),
  ).toHaveAttribute('href', item.meeting_link);
  expect(
    screen.getByRole('link', { name: /View all upcoming meetings/i }),
  ).toHaveAttribute('href', '/meetings');
  expect(screen.queryByText('Some items could not be displayed.')).toBeNull();
  try {
    for (const locale of ['ar', 'fr']) {
      act(() => setLocale(locale));
      const date = new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeZone: 'UTC',
      }).format(new Date(item.date));
      expect(within(card).getByText(date)).toBeVisible();
      expect(within(card).getByText(item.title)).toBeVisible();
    }
    expect(get).toHaveBeenCalledTimes(1);
  } finally {
    act(() => setLocale('en'));
  }
});

it('renders empty only for HTTP 204 and supports retry after a network error', async () => {
  const get = vi
    .spyOn(apiClient, 'get')
    .mockRejectedValueOnce(new Error('Connection unavailable'))
    .mockResolvedValueOnce({ status: 204, data: '' });
  renderDashboard();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'could not be loaded',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Retry dashboard' }));
  expect(
    await screen.findByText('No dashboard data was returned.'),
  ).toBeInTheDocument();
  expect(get).toHaveBeenCalledTimes(2);
});

it('reports forbidden access without exposing protected data or a retry action', async () => {
  const denied = new AxiosError('Denied');
  Object.assign(denied, { response: { status: 403 } });
  vi.spyOn(apiClient, 'get').mockRejectedValue(denied);
  renderDashboard();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'You do not have access',
  );
  expect(screen.queryByRole('button', { name: 'Retry dashboard' })).toBeNull();
});

it('renders synthetic presentation data and filters the chart and team locally', () => {
  const get = vi.spyOn(apiClient, 'get');
  render(
    <MemoryRouter>
      <AssistantDraftProvider>
        <DashboardView state={{ kind: 'ready', data: dashboardExample }} />
      </AssistantDraftProvider>
    </MemoryRouter>,
  );
  expect(
    screen.getByRole('progressbar', { name: 'Pending Tasks' }),
  ).toHaveAttribute('value', '32');
  expect(
    screen.getByRole('img', { name: /All Projects, This Year/ }),
  ).toBeInTheDocument();
  fireEvent.change(screen.getByRole('combobox', { name: 'Project filter' }), {
    target: { value: 'Alpha' },
  });
  expect(
    screen.getByRole('img', { name: /Alpha, This Year/ }),
  ).toBeInTheDocument();
  fireEvent.change(screen.getByRole('combobox', { name: 'Team filter' }), {
    target: { value: 'Engineering' },
  });
  expect(screen.queryByText('Morgan Lee', { exact: true })).toBeNull();
  expect(
    screen.getByRole('progressbar', { name: 'Sam Patel task progress' }),
  ).toHaveAttribute('value', '8');
  expect(get).not.toHaveBeenCalled();
});

function renderShell(signOut = vi.fn(async () => {})) {
  const shell = (id: number) => (
    <QueryClientProvider client={queryClient}>
      <SessionContext
        value={{
          status: 'authenticated',
          profile: {
            user: {
              id,
              name: 'Example Operator',
              email: 'operator@example.test',
              avatar_url: null,
              roles: [],
              permissions: [],
              status: null,
            },
            stats: {},
            teams: [],
            projects: [],
            recent_activities: [],
          },
          signOut,
          signIn: vi.fn(),
          signUp: vi.fn(),
          retry: vi.fn(),
        }}
      >
        <MemoryRouter>
          <Routes>
            <Route element={<AuthenticatedLayout />}>
              <Route index element={<h1>Dashboard</h1>} />
              <Route path="projects" element={<WorkspaceDestinationPage />} />
              <Route path="projects/45" element={<h1>Search destination</h1>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </SessionContext>
    </QueryClientProvider>
  );
  const { rerender } = render(shell(7));
  return { signOut, switchUser: () => rerender(shell(8)) };
}

it('marks the current route and navigates through the compact drawer', () => {
  vi.spyOn(apiClient, 'get').mockResolvedValue({ status: 204 });
  renderShell();
  const nav = screen.getByRole('navigation', { name: 'Workspace' });
  expect(within(nav).getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
  const drawer = screen.getByRole('dialog', { name: 'Workspace navigation' });
  fireEvent.click(within(drawer).getByRole('link', { name: 'Projects' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
  expect(within(nav).getByRole('link', { name: 'Projects' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

it('shows the verified unread total on the authenticated Navbar', async () => {
  const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
    status: 200,
    data: {
      success: true,
      data: [],
      meta: {
        current_page: 1,
        last_page: 1,
        per_page: 15,
        total: 0,
        unread_count: 3,
      },
    },
  });
  renderShell();
  const bell = screen.getByRole('button', { name: 'Notifications' });
  expect(await within(bell).findByText('3')).toBeInTheDocument();
  expect(bell).toHaveAccessibleDescription('Unread: 3');
  expect(get.mock.calls.map(([url]) => url)).toEqual(['/api/v1/notifications']);
});

it('opens a debounced project result by keyboard and keeps session sign-out', async () => {
  await import('@/features/search/GlobalSearch');
  const get = vi.spyOn(apiClient, 'get').mockImplementation(async (url) =>
    url === '/api/v1/projects'
      ? {
          status: 200,
          data: {
            success: true,
            data: { data: [{ id: 45, name: 'Search example' }] },
          },
        }
      : { status: 204 },
  );
  const { signOut, switchUser } = renderShell();
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  const search = screen.getByRole('dialog', { name: 'Search' });
  const input = await within(search).findByRole('searchbox');
  fireEvent.change(input, { target: { value: 'Search example' } });
  expect(get.mock.calls.some(([url]) => url === '/api/v1/projects')).toBe(
    false,
  );
  const result = await within(search).findByRole('link', {
    name: 'Search example',
  });
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  expect(result).toHaveFocus();
  fireEvent.keyDown(result, { key: 'Enter' });
  expect(
    await screen.findByRole('heading', { name: 'Search destination' }),
  ).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    await screen.findByRole('button', { name: 'Remove search Search example' }),
  ).toBeVisible();
  switchUser();
  await within(search).findByRole('searchbox');
  expect(
    screen.queryByRole('button', { name: 'Remove search Search example' }),
  ).toBeNull();
  fireEvent.click(within(search).getByRole('button', { name: 'Close dialog' }));
  fireEvent.click(screen.getByRole('button', { name: 'Account' }));
  fireEvent.click(
    within(screen.getByRole('dialog', { name: 'Account' })).getByRole(
      'button',
      { name: 'Sign out' },
    ),
  );
  expect(signOut).toHaveBeenCalledOnce();
});
it('switches the Navbar language with the dropdown without opening Account', () => {
  renderShell();
  const summary = document.querySelector('header details summary');
  expect(summary).not.toBeNull();
  fireEvent.click(summary!);
  try {
    const french = screen.getByRole('button', { name: 'Français' });
    fireEvent.click(french);
    expect(localStorage.getItem('collabspace.locale')).toBe('fr');
    expect(
      screen.getByRole('link', { name: 'Tableau de bord' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(summary).toHaveFocus();
  } finally {
    setLocale('en');
    localStorage.removeItem('collabspace.locale');
  }
});
