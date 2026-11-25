import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { App } from './App';

afterEach(cleanup);

it('redirects an anonymous visitor from the protected root to sign in', async () => {
  render(<App />);

  const title = await screen.findByRole(
    'heading',
    { level: 1, name: 'Sign In' },
    { timeout: 5000 },
  );
  expect(screen.getByRole('main')).toContainElement(title);
});
