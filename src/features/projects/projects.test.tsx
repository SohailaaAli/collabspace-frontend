import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { fetchDashboard } from '@/features/dashboard/api';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { uploadProjectFile, maxUploadBytes } from '@/features/files/api';
import { assignTeam } from '@/features/teams/api';
import { createProject, projectInput } from './api';
import { apiClient } from '@/shared/api/client';
import { readResource, resourceId } from '@/shared/api/resource';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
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

it('preserves read contract uncertainty and distinguishes HTTP 204', async () => {
  const get = vi
    .spyOn(apiClient, 'get')
    .mockResolvedValueOnce({
      status: 200,
      data: { success: true, data: [{ name: 'unknown' }] },
    })
    .mockResolvedValueOnce({ status: 204, data: '' });
  const signal = new AbortController().signal;
  const filters = { page: 2, search: 'Alpha', priority: 'High' };
  expect(await readResource('/api/v1/projects', signal, filters)).toBe(
    'unmapped',
  );
  expect(get).toHaveBeenCalledWith('/api/v1/projects', {
    signal,
    params: filters,
  });
  expect(await readResource('/api/v1/projects', signal)).toBe('empty');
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
