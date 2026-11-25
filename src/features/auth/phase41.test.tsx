import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { fetchDashboard } from '@/features/dashboard/api';
import { apiClient } from '@/shared/api/client';
import { setLocale } from '@/shared/locale';
import { AuthLayout } from '@/layouts/AuthLayout';
import { verifySession } from './api';
import { RecoveryForm } from './RecoveryForm';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

it('accepts the sanitized identity and preserves nullable profile fields', async () => {
  const user = {
    id: 42,
    name: 'Example Person',
    email: 'person@example.test',
    avatar_url: null,
    roles: [],
    permissions: [],
    status: 'active',
    phone: null,
  };
  vi.spyOn(apiClient, 'get').mockResolvedValue({
    data: {
      success: true,
      message: '',
      data: { user, stats: {}, recent_activities: [], teams: [], projects: [] },
    },
  });
  expect((await verifySession('synthetic-session'))?.user).toEqual(user);
});

it('reads zero counters and empty collections without inferring populated item fields', async () => {
  const collection = { items: [], pagination: {} };
  const overview = { projects: 0, tasks: 0, meetings: 0, teams: 0 };
  vi.spyOn(apiClient, 'get').mockResolvedValue({
    status: 200,
    data: {
      success: true,
      data: {
        overview,
        project_overview: {
          period: 'year',
          year: 2026,
          from: null,
          to: null,
          group_by: 'month',
          data: [],
        },
        active_projects: collection,
        tasks: collection,
        teams: collection,
        recent_files: collection,
        recent_activity: collection,
        upcoming_meetings: { items: [] },
      },
    },
  });
  expect(await fetchDashboard(new AbortController().signal)).toMatchObject({
    kind: 'live',
    data: { overview },
  });
});

it('submits the three documented reset requests without auto sign-in', async () => {
  const post = vi
    .spyOn(apiClient, 'post')
    .mockResolvedValueOnce({
      data: { success: true, data: { expires_in_minutes: 10 } },
    })
    .mockResolvedValueOnce({ data: { success: true } })
    .mockResolvedValueOnce({ data: { success: true } });
  render(
    <MemoryRouter>
      <RecoveryForm />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'person@example.test' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  fireEvent.change(await screen.findByLabelText('Reset code'), {
    target: { value: '012345' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  fireEvent.change(await screen.findByLabelText('Password', { exact: true }), {
    target: { value: 'synthetic-pass' },
  });
  fireEvent.change(screen.getByLabelText('Confirm Password'), {
    target: { value: 'synthetic-pass' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  expect(
    await screen.findByRole('heading', { name: 'Password updated' }),
  ).toBeInTheDocument();
  expect(post.mock.calls).toEqual([
    ['/api/v1/auth/forgot-password', { email: 'person@example.test' }],
    [
      '/api/v1/auth/verify-reset-otp',
      { email: 'person@example.test', otp: '012345' },
    ],
    [
      '/api/v1/auth/reset-password',
      {
        email: 'person@example.test',
        otp: '012345',
        password: 'synthetic-pass',
        password_confirmation: 'synthetic-pass',
      },
    ],
  ]);
});

it('offers the three verified languages and persists selection', () => {
  const { container } = render(
    <AuthLayout>
      <p>Outside</p>
    </AuthLayout>,
  );
  const trigger = container.querySelector('summary')!;
  const popup = container.querySelector('details')!;
  try {
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getAllByRole('button')).toHaveLength(3);
    const english = screen.getByRole('button', { name: 'English' });
    const arabic = screen.getByRole('button', {
      name: '\u0627\u0644\u0639\u0631\u0628\u064a\u0629',
    });
    expect(english).toHaveFocus();
    fireEvent.keyDown(english, { key: 'ArrowDown' });
    expect(arabic).toHaveFocus();
    fireEvent.click(arabic);
    expect(localStorage.getItem('collabspace.locale')).toBe('ar');
    expect(trigger).toHaveFocus();
    expect(popup.open).toBe(false);

    fireEvent.keyDown(trigger, { key: 'ArrowUp' });
    const french = screen.getByRole('button', { name: 'Fran\u00e7ais' });
    expect(french).toHaveFocus();
    expect(arabic).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(french, { key: 'Escape' });
    expect(trigger).toHaveFocus();
    expect(popup.open).toBe(false);

    fireEvent.click(trigger);
    expect(popup.open).toBe(true);
    fireEvent.pointerDown(screen.getByText('Outside'));
    expect(popup.open).toBe(false);
  } finally {
    setLocale('en');
  }
});
