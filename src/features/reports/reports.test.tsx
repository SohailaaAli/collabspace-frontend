import '@testing-library/jest-dom/vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { createTestQueryClient } from '@/test/createTestQueryClient';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { usePermission } from '@/features/authorization/usePermission';
import { readResource } from '@/shared/api/resource';
import { Reports } from './Reports';

vi.mock('@/features/authorization/usePermission');
vi.mock('@/shared/api/resource', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/api/resource')>()),
  readResource: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function openReports(path: string, allowed: boolean) {
  vi.mocked(usePermission).mockReturnValue(allowed);
  vi.mocked(readResource).mockResolvedValue('unmapped');
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <Reports />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it('keeps a denied member report distinct from the personal report', async () => {
  openReports('/reports?member=42', false);
  expect(screen.getByText('Access denied.')).toBeVisible();
  expect(readResource).not.toHaveBeenCalled();
});

it('loads the authorized member endpoint and does not interpret unknown values', async () => {
  openReports('/reports?member=42', true);
  expect(
    await screen.findByRole('heading', { name: 'Member productivity' }),
  ).toBeVisible();
  await waitFor(() =>
    expect(
      screen.getAllByText('Report data is currently unavailable.'),
    ).toHaveLength(1),
  );
  expect(readResource).toHaveBeenCalledWith(
    '/api/v1/reports/users/42',
    expect.any(AbortSignal),
  );
  expect(readResource).not.toHaveBeenCalledWith(
    '/api/v1/reports/users',
    expect.anything(),
  );
});
