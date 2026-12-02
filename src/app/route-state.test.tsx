import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { RouteFailure, RouteState } from './RouteState';
import { routes } from './router';

afterEach(cleanup);

it('uses the app wildcard for an unknown route with dashboard and back actions', async () => {
  const router = createMemoryRouter(routes, {
    initialEntries: ['/unknown-example'],
  });
  render(<RouterProvider router={router} />);
  expect(
    screen.getByRole('heading', { name: 'Page not found.' }),
  ).toBeVisible();
  expect(screen.getByRole('link', { name: 'Go to Dashboard' })).toHaveAttribute(
    'href',
    '/',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
  expect(
    router.state.navigation.location?.pathname ??
      router.state.location.pathname,
  ).toBe('/');
});

it.each([404, 503])('distinguishes route response %i', async (status) => {
  const router = createMemoryRouter([
    {
      path: '/',
      loader: () => {
        throw new Response(null, { status });
      },
      errorElement: <RouteFailure />,
      HydrateFallback: () => null,
    },
  ]);
  render(<RouterProvider router={router} />);
  expect(
    await screen.findByRole('heading', {
      name:
        status === 404 ? 'Page not found.' : 'This page could not be opened.',
    }),
  ).toBeVisible();
  expect(!!screen.queryByRole('button', { name: 'Try again' })).toBe(
    status !== 404,
  );
});

it('retries the current page from the unavailable state', () => {
  const retry = vi.fn();
  render(
    <MemoryRouter>
      <RouteState onRetry={retry} />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(retry).toHaveBeenCalledOnce();
});
