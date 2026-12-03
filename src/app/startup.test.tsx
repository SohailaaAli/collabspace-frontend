import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { startApplication } from './bootstrap';
import { startupModuleTimeoutMs } from './startup-deadline';

const dashboardImport = vi.hoisted(() => {
  const module = { DashboardPage: () => null };
  let finish = () => {};
  const promise = new Promise<typeof module>((resolve) => {
    finish = () => resolve(module);
  });
  return { promise, finish };
});

vi.mock('@/pages/DashboardPage', () => dashboardImport.promise);

afterAll(async () => {
  dashboardImport.finish();
  await dashboardImport.promise;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  localStorage.removeItem('collabspace.locale');
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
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

describe('cold-start route import', () => {
  let App: typeof import('./App').App;
  beforeAll(async () => {
    // Router initialization starts the lazy deadline during the module import.
    vi.useFakeTimers();
    ({ App } = await import('./App'));
  });

  it('replaces an unanswered protected route import with a retry on cold startup', async () => {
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
});

it('reports a rejected entry import immediately in the remembered locale', async () => {
  vi.useFakeTimers();
  localStorage.setItem('collabspace.locale', 'fr');
  const initialTimers = vi.getTimerCount();
  const root = document.createElement('div');
  await startApplication(root, () =>
    Promise.reject(new Error('Module unavailable')),
  );
  expect(root.querySelector('[role=status]')).toBeNull();
  expect(root.querySelector('[role=alert]')).toHaveTextContent(
    'Impossible d’ouvrir cette page.',
  );
  expect(root.querySelector('button')).toHaveTextContent('Réessayer');
  expect(document.documentElement.lang).toBe('fr');
  expect(vi.getTimerCount()).toBe(initialTimers);
});
