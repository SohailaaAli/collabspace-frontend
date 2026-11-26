import { setLocale } from '@/shared/locale';
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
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
import { apiClient } from '@/shared/api/client';
import { DashboardView } from './DashboardView';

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
          <DashboardPage />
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
  });
  resolveResponse({ status: 200, data: { arbitrary: 'unverified' } });
  expect(
    await screen.findByText('Dashboard data is awaiting a verified contract.'),
  ).toBeInTheDocument();
  expect(screen.queryByText('unverified')).toBeNull();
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
      <DashboardView state={{ kind: 'ready', data: dashboardExample }} />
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
  render(
    <SessionContext
      value={{
        status: 'authenticated',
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
          </Route>
        </Routes>
      </MemoryRouter>
    </SessionContext>,
  );
  return signOut;
}

it('marks the current route and navigates through the compact drawer', () => {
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

it('keeps search local and routes account sign-out through the session provider', () => {
  const signOut = renderShell();
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  const search = screen.getByRole('dialog', { name: 'Search navigation' });
  fireEvent.change(within(search).getByRole('searchbox'), {
    target: { value: 'zzzz' },
  });
  expect(within(search).getByRole('status')).toHaveTextContent(
    'No matching workspace pages.',
  );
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
