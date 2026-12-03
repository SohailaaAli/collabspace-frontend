import '@testing-library/jest-dom/vitest';
import { readFileSync } from 'node:fs';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { AuthLayout } from './AuthLayout';
import { Navbar } from './Navbar';
import { MemoryRouter } from 'react-router';

afterEach(cleanup);

it('provides an accessible brand name on guest and workspace navigation', () => {
  const view = render(
    <AuthLayout>
      <div />
    </AuthLayout>,
  );
  const wordmark = screen.getByText('CollabSpace');
  expect(wordmark).toHaveAttribute('dir', 'ltr');
  expect(wordmark.previousElementSibling).toHaveAttribute('alt', '');
  expect(wordmark.previousElementSibling).toHaveAttribute('width', '32');
  view.rerender(
    <MemoryRouter>
      <Navbar brandTo="/" items={[]} />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: 'CollabSpace' })).toHaveAttribute(
    'href',
    '/',
  );
});

it('uses the standalone SVG asset as the browser favicon', () => {
  expect(readFileSync('index.html', 'utf8')).toContain(
    'rel="icon" type="image/svg+xml" href="/src/assets/brand-mark.svg"',
  );
  expect(readFileSync('src/assets/brand-mark.svg', 'utf8')).toContain(
    'viewBox="0 0 32 32"',
  );
});
