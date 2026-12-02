import '@testing-library/jest-dom/vitest';
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { createTestQueryClient } from '@/test/createTestQueryClient';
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
import { usePermission } from '@/features/authorization/usePermission';
import { apiClient } from '@/shared/api/client';
import { AxiosError } from 'axios';
import { Reports } from './Reports';

vi.mock('@/features/authorization/usePermission');

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

function openReports(path: string, allowed: boolean) {
  vi.mocked(usePermission).mockReturnValue(allowed);
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <Reports />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it('keeps a denied member report distinct from the personal report', async () => {
  const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ status: 204 });
  openReports('/reports?member=42', false);
  expect(screen.getByText('Access denied.')).toBeVisible();
  expect(get).not.toHaveBeenCalled();
});

it('loads the authorized member endpoint and does not interpret unknown values', async () => {
  const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
    status: 200,
    data: { success: true, data: { unverified: 70 } },
  });
  openReports('/reports?member=42', true);
  expect(
    await screen.findByRole('heading', { name: 'Member productivity' }),
  ).toBeVisible();
  await waitFor(() =>
    expect(
      screen.getAllByText('Report data is currently unavailable.'),
    ).toHaveLength(1),
  );
  expect(get).toHaveBeenCalledExactlyOnceWith(
    '/api/v1/reports/users/42',
    expect.objectContaining({
      signal: expect.any(AbortSignal),
      timeout: 10_000,
    }),
  );
  expect(screen.queryByText('70')).not.toBeInTheDocument();
});

it('executes all four report GETs independently and retries only the failed report', async () => {
  const problem = (status: number) =>
    Object.assign(new AxiosError('Request failed'), { response: { status } });
  const get = vi.spyOn(apiClient, 'get').mockImplementation(async (path) => {
    switch (path) {
      case '/api/v1/reports/projects':
        return { status: 204 };
      case '/api/v1/reports/tasks':
        throw problem(403);
      case '/api/v1/reports/teams':
        throw problem(503);
      case '/api/v1/reports/users':
        return {
          status: 200,
          data: { success: true, data: [{ unverified: 0 }] },
        };
      default:
        throw new Error('Unexpected request');
    }
  });
  openReports('/reports', false);
  expect(await screen.findAllByText('Access denied.')).toHaveLength(2);
  expect(await screen.findAllByText('No entries to display.')).toHaveLength(2);
  expect(
    await screen.findByText('Report data is currently unavailable.'),
  ).toBeVisible();
  expect(screen.getByText('Your activity')).toBeVisible();
  expect(get.mock.calls.map(([path]) => path).sort()).toEqual([
    '/api/v1/reports/projects',
    '/api/v1/reports/tasks',
    '/api/v1/reports/teams',
    '/api/v1/reports/users',
  ]);
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(get).toHaveBeenCalledTimes(5));
  expect(get.mock.calls.at(-1)?.[0]).toBe('/api/v1/reports/teams');
  expect(
    within(screen.getByRole('region', { name: 'Reports' })).queryByRole(
      'button',
      { name: 'Submit' },
    ),
  ).toBeNull();
});

it('attempts the request when TanStack Query considers the browser offline', async () => {
  onlineManager.setOnline(false);
  const get = vi
    .spyOn(apiClient, 'get')
    .mockRejectedValue(new AxiosError('Offline', AxiosError.ERR_NETWORK));
  openReports('/reports?member=42', true);
  expect(
    await screen.findByRole('button', { name: 'Try again' }),
  ).toBeVisible();
  expect(get).toHaveBeenCalledTimes(1);
});
