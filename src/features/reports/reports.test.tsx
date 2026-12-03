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

const personalCapture = {
  success: true,
  data: {
    user: { id: 121, name: 'Test User' },
    tasks: {
      total_assigned: 0,
      completed: 0,
      in_progress: 0,
      pending: 0,
      overdue: 0,
      completion_rate: 0,
      on_time_rate: 100,
    },
    meetings: { total_invited: 0, attended: 0, attendance_rate: 100 },
    files: {
      uploaded_count: 2,
      total_size_bytes: 347176,
      formatted_size: '339.04 KB',
    },
    productivity: { score: 50, performance_level: 'Good' },
    chart: {
      period: 'year',
      year: 2026,
      from: '2026-01-01',
      to: '2026-12-31',
      group_by: 'month',
      data: Array.from({ length: 12 }, (_, index) => ({
        label: 'Month ' + (index + 1),
        month: 'Month',
        month_number: index + 1,
        year: 2026,
        is_future: false,
        created_tasks: 0,
        completed_tasks: 0,
      })),
    },
  },
};

it('renders verified personal productivity and its zero-valued monthly points', async () => {
  vi.spyOn(apiClient, 'get').mockImplementation(async (path) =>
    path === '/api/v1/reports/users'
      ? { status: 200, data: personalCapture }
      : { status: 204 },
  );
  openReports('/reports', false);
  expect(
    await screen.findByRole('heading', { name: 'Personal productivity' }),
  ).toBeVisible();
  expect(screen.getByText(/50 \/ 100/)).toBeVisible();
  expect(screen.getAllByText('100%')).toHaveLength(2);
  expect(
    screen.getByText(
      'The server can return a rate even when there are no tasks or meetings to measure.',
    ),
  ).toBeVisible();
  expect(
    screen.getByRole('img', { name: /January 2026 0.*December 2026 0/ }),
  ).toBeVisible();
});

it('keeps a verified report visible when its monthly series is empty', async () => {
  const capture = structuredClone(personalCapture);
  capture.data.chart.data = [];
  vi.spyOn(apiClient, 'get').mockImplementation(async (path) =>
    path === '/api/v1/reports/users'
      ? { status: 200, data: capture }
      : { status: 204 },
  );
  openReports('/reports', false);
  const heading = await screen.findByRole('heading', {
    name: 'Personal productivity',
  });
  const card = heading.parentElement!;
  expect(within(card).getByText('No entries to display.')).toBeVisible();
  expect(within(card).queryByRole('img')).toBeNull();
  expect(within(card).getByText(/50 \/ 100/)).toBeVisible();
});
