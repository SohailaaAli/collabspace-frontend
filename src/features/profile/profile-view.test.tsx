import '@testing-library/jest-dom/vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { SessionContext } from '@/features/auth/session-context';
import { apiClient } from '@/shared/api/client';
import { createTestQueryClient } from '@/test/createTestQueryClient';
import { Profile } from './Profile';
import { readProfileStats } from './model';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function open(path: string, recent_activities: unknown = []) {
  const refreshProfile = vi.fn(async () => {});
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <SessionContext
        value={{
          status: 'authenticated',
          signIn: vi.fn(),
          signUp: vi.fn(),
          signOut: vi.fn(),
          retry: vi.fn(),
          refreshProfile,
          profile: {
            user: {
              id: 1,
              name: 'Example User',
              email: 'example@example.test',
              avatar_url: 'https://example.test/avatar.png',
              roles: [],
              permissions: [],
              status: null,
            },
            stats: { completed_tasks: 0, total_tasks: 3, hours_worked: 0 },
            recent_activities,
            teams: [],
            projects: [
              { id: 5, name: 'Example' },
              { id: 6, name: 'Example' },
            ],
          },
        }}
      >
        <MemoryRouter initialEntries={[path]}>
          <Profile />
        </MemoryRouter>
      </SessionContext>
    </QueryClientProvider>,
  );
  return refreshProfile;
}

it('renders zero metrics, disambiguated projects, and empty activity', () => {
  open('/profile');
  expect(screen.getAllByText('0')).toHaveLength(2);
  expect(screen.getByText('Total tasks 3')).toBeVisible();
  expect(screen.getByRole('link', { name: /Example\s*#5/ })).toHaveAttribute(
    'href',
    '/projects/5',
  );
  const activity = screen.getByRole('heading', {
    name: 'Recent activity',
  }).parentElement!;
  expect(within(activity).getByText('No entries to display.')).toBeVisible();
  expect(readProfileStats({ completed_tasks: '0', hours_worked: 0 })).toEqual({
    completed: undefined,
    total: undefined,
    hours: 0,
  });
});

it('validates and reveals password inputs without submitting the disputed contract', () => {
  const put = vi.spyOn(apiClient, 'put');
  open('/profile/settings');
  const next = screen.getByLabelText('New password');
  const confirmation = screen.getByLabelText('Confirm Password');
  fireEvent.change(next, { target: { value: 'short' } });
  fireEvent.blur(next);
  fireEvent.change(confirmation, { target: { value: 'different' } });
  fireEvent.blur(confirmation);
  expect(screen.getByText('Use at least 8 characters.')).toBeVisible();
  expect(screen.getByText('Passwords must match.')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Show passwords' }));
  expect(next).toHaveAttribute('type', 'text');
  expect(
    screen.getByRole('button', { name: 'Change password' }),
  ).toBeDisabled();
  expect(put).not.toHaveBeenCalled();
});

it('refreshes identity after confirmed avatar removal', async () => {
  const remove = vi
    .spyOn(apiClient, 'delete')
    .mockResolvedValue({ status: 204 });
  const refresh = open('/profile/settings');
  fireEvent.click(screen.getByRole('button', { name: 'Remove profile image' }));
  expect(await screen.findByText('Profile saved.')).toBeVisible();
  expect(remove).toHaveBeenCalledExactlyOnceWith('/api/v1/auth/profile/avatar');
  expect(refresh).toHaveBeenCalledOnce();
});

it('clears only the selected avatar and releases its preview', async () => {
  const remove = vi.spyOn(apiClient, 'delete');
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn().mockResolvedValue({ width: 30, height: 30, close: vi.fn() }),
  );
  const revoke = vi.fn();
  vi.stubGlobal(
    'URL',
    Object.assign(class extends URL {}, {
      createObjectURL: () => 'blob:example-avatar',
      revokeObjectURL: revoke,
    }),
  );
  open('/profile/settings');
  const file = document.querySelector('input[type=file]')!;
  fireEvent.change(file, {
    target: {
      files: [new File(['image'], 'example-avatar.png', { type: 'image/png' })],
    },
  });
  expect(await screen.findByText('example-avatar.png')).toBeVisible();
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled(),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Clear selected image' }));
  expect(screen.queryByText('example-avatar.png')).toBeNull();
  expect(
    screen.getByRole('button', { name: 'Remove profile image' }),
  ).toBeEnabled();
  expect(remove).not.toHaveBeenCalled();
  expect(revoke).toHaveBeenCalledWith('blob:example-avatar');
});

it.each([
  ['tasks', 2],
  ['files', 1],
])('loads only the personal %s endpoint', async (resource, count) => {
  const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ status: 204 });
  open('/profile/' + resource);
  expect(await screen.findAllByText('No entries to display.')).toHaveLength(
    count,
  );
  expect(get).toHaveBeenCalledExactlyOnceWith(
    '/api/v1/auth/profile/' + resource,
    expect.objectContaining({ signal: expect.any(AbortSignal) }),
  );
});
