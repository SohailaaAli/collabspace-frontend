import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { App } from './App';

afterEach(cleanup);

it('redirects an anonymous visitor from the protected root to sign in', async () => {
  render(<App />);

  expect(await screen.findByRole('main')).toContainElement(
    screen.getByRole('heading', { level: 1, name: 'Sign In' }),
  );
});
