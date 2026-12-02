import '@testing-library/jest-dom/vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { apiClient } from '@/shared/api/client';
import { createTestQueryClient } from '@/test/createTestQueryClient';
import { GlobalSearch } from './GlobalSearch';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderSearch(recent: string[] = []) {
  const onRecent = vi.fn();
  const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ status: 204 });
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter>
        <GlobalSearch recent={recent} onRecent={onRecent} onClose={vi.fn()} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { onRecent, get, input: screen.getByRole('searchbox') };
}

it('shows empty search history below an empty input', () => {
  const { input, get } = renderSearch();
  expect(input).toHaveValue('');
  expect(
    screen.getByRole('heading', { name: 'Recent searches' }),
  ).toBeVisible();
  expect(
    screen.getByText('Your recent searches will appear here.'),
  ).toBeVisible();
  expect(get).not.toHaveBeenCalled();
});

it('allows re-running and clearing recent searches', () => {
  const { input, onRecent } = renderSearch(['Example term']);
  expect(input).toHaveValue('');
  fireEvent.click(
    screen.getByRole('button', { name: 'Remove search Example term' }),
  );
  expect(onRecent).toHaveBeenCalledWith([]);
  fireEvent.click(screen.getByRole('button', { name: 'Clear history' }));
  expect(onRecent).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole('button', { name: 'Example term' }));
  expect(input).toHaveValue('Example term');
  expect(input).toHaveFocus();
  expect(screen.queryByRole('heading', { name: 'Recent searches' })).toBeNull();
});

it('shows the unmatched query and restores the empty focused input when cleared', async () => {
  const { input } = renderSearch();
  fireEvent.change(input, { target: { value: 'xyz123notfound' } });
  expect(
    await screen.findByRole('heading', { name: 'No matching results.' }),
  ).toBeVisible();
  expect(screen.getByText('xyz123notfound')).toBeVisible();
  expect(
    screen.getByText('Try a different keyword or check your spelling.'),
  ).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
  expect(input).toHaveValue('');
  expect(input).toHaveFocus();
});
