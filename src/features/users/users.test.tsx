import '@testing-library/jest-dom/vitest';
import { AxiosError } from 'axios';
import { QueryClientProvider } from '@tanstack/react-query';
import { createTestQueryClient } from '@/test/createTestQueryClient';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AuthenticatedLayout } from '@/layouts/AuthenticatedLayout';
import { SessionContext } from '@/features/auth/session-context';
import type { SessionContextValue } from '@/features/auth/session-context';
import { RequirePermission } from '@/features/authorization/Access';
import { canAccess } from '@/features/authorization/policy';
import { apiClient } from '@/shared/api/client';
import { createUser, deleteUser, updateUser } from './api';
import { decodeUser, decodeUsers } from './model';
import { Users } from './Users';

const user = {
  id: 42,
  name: 'Sample User',
  email: 'user@example.test',
  role: 'Team Member',
  status: 'active',
  job_title: 'Designer',
  years_of_experience: 0,
};

beforeEach(() => {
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
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
});

function renderUsers(role: unknown, id = 7) {
  const retry = vi.fn();
  const session: SessionContextValue = {
    status: 'authenticated',
    profile: {
      user: {
        id,
        name: 'Example Operator',
        email: 'operator@example.test',
        avatar_url: null,
        roles: [role],
        permissions: ['Administrator'],
        status: 'active',
      },
      stats: null,
      recent_activities: [],
      teams: [],
      projects: [],
    },
    retry,
    signIn: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
  };
  const client = createTestQueryClient();
  render(
    <QueryClientProvider client={client}>
      <SessionContext.Provider value={session}>
        <MemoryRouter initialEntries={['/admin/users']}>
          <Routes>
            <Route element={<AuthenticatedLayout />}>
              <Route element={<RequirePermission permission="manageUsers" />}>
                <Route path="/admin/users" element={<Users />} />
              </Route>
            </Route>
          </Routes>
        </MemoryRouter>
      </SessionContext.Provider>
    </QueryClientProvider>,
  );
  return { retry };
}

it.each([
  ['Administrator', true, true],
  ['Project Manager', false, true],
  ['Team Member', false, false],
  ['Team Lead', false, false],
  [{ name: 'Administrator' }, false, false],
] as const)(
  'applies documented policies and protects directory for %j',
  async (role, admin, create) => {
    expect(canAccess('manageUsers', [role])).toBe(admin);
    expect(canAccess('createProject', [role])).toBe(create);
    expect(canAccess('viewMemberProductivity', [role])).toBe(create);
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
      status: 200,
      data: { success: true, data: [user] },
    });
    renderUsers(role);
    if (admin) {
      expect(
        screen.getByRole('link', { name: 'User Management' }),
      ).toBeInTheDocument();
      expect(
        await screen.findByRole('button', { name: user.name }),
      ).toBeInTheDocument();
      expect(get).toHaveBeenCalledWith(
        '/api/v1/users',
        expect.objectContaining({ params: { per_page: 15 } }),
      );
    } else {
      expect(screen.getByText('Access denied.')).toBeInTheDocument();
      expect(
        screen.queryByRole('link', { name: 'User Management' }),
      ).toBeNull();
      expect(screen.queryByRole('button', { name: 'Add user' })).toBeNull();
      expect(get.mock.calls.map(([url]) => url)).toEqual([
        '/api/v1/notifications',
      ]);
    }
  },
);

it('withholds controls when the server denies an administrator directory request', async () => {
  vi.spyOn(apiClient, 'get').mockRejectedValue(
    Object.assign(new AxiosError('Denied'), { response: { status: 403 } }),
  );
  renderUsers('Administrator');
  expect(await screen.findByText('Access denied.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Add user' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
});

it('refreshes the current session after editing its own role', async () => {
  vi.spyOn(apiClient, 'get').mockImplementation(async (path) => ({
    status: 200,
    data: { success: true, data: path.endsWith('/42') ? user : [user] },
  }));
  const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ status: 204 });
  const { retry } = renderUsers('Administrator', 42);
  fireEvent.click(await screen.findByRole('button', { name: user.name }));
  fireEvent.click(await screen.findByRole('button', { name: 'Edit user' }));
  const dialog = screen.getByRole('dialog', { name: 'Edit user' });
  fireEvent.change(within(dialog).getByLabelText('System role'), {
    target: { value: 'Project Manager' },
  });
  fireEvent.change(within(dialog).getByLabelText('Status'), {
    target: { value: 'inactive' },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Continue' }));
  await within(dialog).findByRole('status');
  expect(put).toHaveBeenCalledWith('/api/v1/users/42', {
    role: 'Project Manager',
    status: 'inactive',
    job_title: 'Designer',
  });
  expect(retry).toHaveBeenCalledOnce();
});

it('validates writes, distinguishes unconfirmed data and handles documented endpoints', async () => {
  const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ status: 201 });
  const remove = vi
    .spyOn(apiClient, 'delete')
    .mockResolvedValue({ status: 200, data: {} });
  const input = {
    name: user.name,
    email: user.email,
    password: 'synthetic-password',
    role: user.role,
    status: user.status,
    job_title: user.job_title,
  };
  await expect(createUser({ ...input, role: 'Team Lead' })).rejects.toThrow();
  expect(post).not.toHaveBeenCalled();
  await expect(createUser(input)).resolves.toBe('confirmed');
  expect(post).toHaveBeenCalledWith('/api/v1/users', input);
  await expect(updateUser(0, input)).rejects.toThrow();
  await expect(deleteUser(42)).resolves.toBe('unconfirmed');
  expect(remove).toHaveBeenCalledWith('/api/v1/users/42');
  expect(decodeUser({ success: true, data: user }, 42)?.experience).toBe(0);
  expect(decodeUser(user, 99)).toBeUndefined();
  expect(decodeUsers({ results: [] }).incomplete).toBe(true);
  expect(() => decodeUsers({ success: false })).toThrow();
});

it('requires explicit deletion confirmation and reports forbidden mutations', async () => {
  vi.spyOn(apiClient, 'get').mockImplementation(async (path) => ({
    status: 200,
    data: path.endsWith('/42') ? user : [user],
  }));
  const remove = vi
    .spyOn(apiClient, 'delete')
    .mockRejectedValue(
      Object.assign(new AxiosError('Denied'), { response: { status: 403 } }),
    );
  renderUsers('Administrator');
  fireEvent.click(await screen.findByRole('button', { name: user.name }));
  fireEvent.click(await screen.findByRole('button', { name: 'Delete user' }));
  const dialog = screen.getByRole('dialog', { name: 'Delete user' });
  expect(within(dialog).getByText(user.name)).toBeInTheDocument();
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Continue' }));
  expect(await within(dialog).findByRole('alert')).toHaveTextContent(
    'Access denied.',
  );
  expect(remove).toHaveBeenCalledWith('/api/v1/users/42');
});
