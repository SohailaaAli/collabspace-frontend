import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { apiClient } from '@/shared/api/client';
import { createTestQueryClient } from '@/test/createTestQueryClient';
import { Assistant, DashboardAssistant } from './Assistant';
import { AssistantDraftProvider } from './draft';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderWorkspace() {
  const client = createTestQueryClient();
  const workspace = (identity: number) => (
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AssistantDraftProvider key={identity}>
          <Routes>
            <Route
              index
              element={<DashboardAssistant className="dashboard" />}
            />
            <Route path="/ask-ai" element={<Assistant />} />
          </Routes>
        </AssistantDraftProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
  const view = render(workspace(1));
  return { switchUser: () => view.rerender(workspace(2)) };
}

it('keeps the embedded draft and selected project across expand and collapse', async () => {
  vi.spyOn(apiClient, 'get').mockResolvedValue({
    status: 200,
    data: {
      success: true,
      data: {
        data: [{ id: 45, name: 'Example project' }],
        meta: { current_page: 1, last_page: 1 },
      },
    },
  });
  const post = vi.spyOn(apiClient, 'post');
  renderWorkspace();
  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: 'A draft' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Project scope' }));
  fireEvent.focus(screen.getByRole('combobox'));
  fireEvent.click(
    await screen.findByRole('option', { name: 'Example project' }),
  );
  fireEvent.submit(screen.getByRole('textbox').closest('form')!);
  expect(post).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();

  fireEvent.click(screen.getByRole('link', { name: 'Expand assistant' }));
  expect(screen.getByRole('textbox')).toHaveValue('A draft');
  expect(screen.getByRole('combobox')).toHaveValue('Example project');
  fireEvent.click(screen.getByRole('button', { name: 'Project scope' }));
  fireEvent.click(screen.getByRole('button', { name: 'Project scope' }));
  expect(screen.getByRole('combobox')).toHaveValue('Example project');

  fireEvent.click(screen.getByRole('link', { name: 'Return to dashboard' }));
  expect(screen.getByRole('heading', { name: 'Ask AI' })).toBeVisible();
  expect(screen.getByRole('textbox')).toHaveValue('A draft');
  fireEvent.focus(screen.getByRole('combobox'));
  expect(
    await screen.findByRole('option', {
      name: 'Example project',
      selected: true,
    }),
  ).toBeVisible();
});

it('discards the workspace draft and scope when the signed-in identity changes', () => {
  vi.spyOn(apiClient, 'get').mockResolvedValue({ status: 204 });
  const { switchUser } = renderWorkspace();
  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: 'Private draft' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Project scope' }));
  switchUser();
  expect(screen.getByRole('textbox')).toHaveValue('');
  expect(screen.queryByRole('combobox')).toBeNull();
});

it('fills the expanded draft from a suggested question without sending', () => {
  const post = vi.spyOn(apiClient, 'post');
  renderWorkspace();
  fireEvent.click(screen.getByRole('link', { name: 'Expand assistant' }));
  fireEvent.click(
    screen.getByRole('button', { name: 'Summarize workspace progress' }),
  );
  expect(screen.getByRole('textbox')).toHaveValue(
    'Summarize workspace progress',
  );
  expect(screen.getByRole('textbox')).toHaveFocus();
  expect(post).not.toHaveBeenCalled();
});
