import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { startApplication } from './bootstrap';
import { startupModuleTimeoutMs } from './startup-deadline';

vi.mock('@/pages/DashboardPage', () => new Promise(() => {}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('offers recovery when the application entry gets stuck and ignores its late resolution', async () => {
  vi.useFakeTimers();
  const root = document.createElement('div');
  const mountApp = vi.fn();
  let finish: (value: { mountApp: typeof mountApp }) => void = () => {};
  const pending = new Promise<{ mountApp: typeof mountApp }>((resolve) => {
    finish = resolve;
  });
  const startup = startApplication(root, () => pending);
  expect(root.querySelector('[role=status]')).toHaveTextContent('Please wait');
  await vi.advanceTimersByTimeAsync(startupModuleTimeoutMs);
  await startup;
  expect(root.querySelector('[role=alert]')).toHaveTextContent(
    'This page could not be opened.',
  );
  expect(root.querySelector('button')).toHaveTextContent('Try again');
  finish({ mountApp });
  await Promise.resolve();
  expect(mountApp).not.toHaveBeenCalled();
});

it('replaces an unanswered protected route import with a retry on cold startup', async () => {
  vi.useFakeTimers();
  const { App } = await import('./App');
  render(<App />);
  expect(screen.getByRole('status')).toHaveTextContent('Please wait');
  await act(async () => {
    await vi.advanceTimersByTimeAsync(startupModuleTimeoutMs);
  });
  expect(
    screen.getByRole('heading', { name: 'This page could not be opened.' }),
  ).toBeVisible();
  expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible();
});
