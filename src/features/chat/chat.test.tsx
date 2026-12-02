import '@testing-library/jest-dom/vitest';
import { SessionContext } from '@/features/auth/session-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { createTestQueryClient } from '@/test/createTestQueryClient';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { AxiosError } from 'axios';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { Notifications } from '@/features/notifications/Notifications';
import { apiClient } from '@/shared/api/client';
import { translations } from '@/shared/translations';
import { Chats } from './Chats';
import { sendMessage } from './api';
import {
  decodeNotifications,
  notificationDestination,
} from '@/features/notifications/api';

const projectList = {
  success: true,
  data: {
    data: [
      {
        id: 45,
        name: 'Example Project',
        progress_percentage: 0,
        files_count: 0,
        teams: [],
      },
    ],
    meta: { current_page: 1, last_page: 1, per_page: 15, total: 1 },
  },
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('sends only the documented reply, file and mention fields', async () => {
  const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ status: 201 });
  await expect(
    sendMessage(45, '  Review this report  ', 64, {
      file: 71,
      mentions: [20, 22],
    }),
  ).resolves.toBe('confirmed');
  expect(post).toHaveBeenCalledExactlyOnceWith('/api/v1/projects/45/messages', {
    message: 'Review this report',
    parent_id: 64,
    file_attachment_id: 71,
    mentions: [20, 22],
  });
  await expect(
    sendMessage(45, 'Invalid file', undefined, { file: -1, mentions: [] }),
  ).rejects.toThrow();
  expect(post).toHaveBeenCalledTimes(1);
});

it('keeps unknown notifications readable without making unverified destinations clickable', () => {
  const row = {
    id: 'd29d8ae8-97ea-47b4-b21a-afaafbd4ef15',
    type: 'unknown-event',
    title: 'Example event',
    message: 'An example update',
    data: { type: 'chat_mention', project_id: 45, message_id: 64 },
    is_read: true,
    read_at: '2026-10-28T20:51:19+00:00',
    created_at: '2026-10-27T11:52:19+00:00',
  };
  const body = {
    success: true,
    data: [row],
    meta: {
      current_page: 2,
      last_page: 3,
      per_page: 15,
      total: 31,
      unread_count: 0,
    },
  };
  expect(decodeNotifications(body, 2)).toMatchObject({
    data: [row],
    meta: { unread_count: 0 },
  });
  expect(notificationDestination(row)).toBeUndefined();
  expect(() => decodeNotifications(body, 1)).toThrow(/requested page/);
});

function renderScreen(children: React.ReactNode) {
  const client = createTestQueryClient();
  return render(
    <QueryClientProvider client={client}>
      <SessionContext
        value={{
          status: 'authenticated',
          signIn: vi.fn(),
          signUp: vi.fn(),
          signOut: vi.fn(),
          retry: vi.fn(),
        }}
      >
        <MemoryRouter initialEntries={['/chats/45']}>{children}</MemoryRouter>
      </SessionContext>
    </QueryClientProvider>,
  );
}

function renderChat() {
  return renderScreen(
    <Routes>
      <Route path="/chats/:projectId" element={<Chats />} />
    </Routes>,
  );
}

it('sends only validated text to the selected project and re-reads history', async () => {
  const get = vi
    .spyOn(apiClient, 'get')
    .mockImplementation(async (path) =>
      path.endsWith('/projects')
        ? { status: 200, data: projectList }
        : { status: 204 },
    );
  const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ status: 201 });
  renderChat();
  const draft = await screen.findByLabelText('Write a message');
  fireEvent.change(draft, { target: { value: ' Hello project ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send message' }));
  expect(await screen.findByText('Message sent.')).toBeInTheDocument();
  expect(draft).toHaveValue('');
  expect(post).toHaveBeenCalledExactlyOnceWith('/api/v1/projects/45/messages', {
    message: 'Hello project',
  });
  expect(
    get.mock.calls.filter(([path]) => path.endsWith('/messages')),
  ).toHaveLength(2);
});

it('preserves drafts after uncertainty and prevents resubmitting the same text', async () => {
  vi.spyOn(apiClient, 'get').mockImplementation(async (path) =>
    path.endsWith('/projects')
      ? { status: 200, data: projectList }
      : { status: 200, data: { items: [{}] } },
  );
  const post = vi
    .spyOn(apiClient, 'post')
    .mockResolvedValue({ status: 200, data: {} });
  renderChat();
  const draft = await screen.findByLabelText('Write a message');
  fireEvent.change(draft, { target: { value: 'Unconfirmed' } });
  const button = screen.getByRole('button', { name: 'Send message' });
  fireEvent.click(button);
  expect(
    await screen.findByText(translations.en.unconfirmed),
  ).toBeInTheDocument();
  expect(button).toBeDisabled();
  expect(draft).toHaveValue('Unconfirmed');
  fireEvent.click(button);
  expect(post).toHaveBeenCalledTimes(1);
  expect(
    screen.getByText('Message history could not be displayed.'),
  ).toBeInTheDocument();
});

it('keeps an ambiguous network send as a draft without automatic retry', async () => {
  vi.spyOn(apiClient, 'get').mockImplementation(async (path) =>
    path.endsWith('/projects')
      ? { status: 200, data: projectList }
      : { status: 204 },
  );
  const post = vi
    .spyOn(apiClient, 'post')
    .mockRejectedValue(new AxiosError('Network', AxiosError.ERR_NETWORK));
  renderChat();
  const draft = await screen.findByLabelText('Write a message');
  fireEvent.change(draft, { target: { value: 'Keep this text' } });
  const button = screen.getByRole('button', { name: 'Send message' });
  fireEvent.click(button);
  expect(await screen.findByRole('alert')).toHaveTextContent(
    translations.en.unconfirmed,
  );
  expect(draft).toHaveValue('Keep this text');
  expect(button).toBeDisabled();
  expect(post).toHaveBeenCalledTimes(1);
});

it('suppresses writes if the conversation is forbidden', async () => {
  const denial = Object.assign(new AxiosError('Denied'), {
    response: { status: 403 },
  });
  vi.spyOn(apiClient, 'get').mockImplementation(async (path) => {
    if (path.endsWith('/projects')) return { status: 200, data: projectList };
    throw denial;
  });
  renderChat();
  expect(await screen.findByText('Access denied.')).toBeInTheDocument();
  expect(screen.queryByLabelText('Write a message')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
});

it('filters the notification request and invalidates after confirmed mark-all', async () => {
  const id = 'd29d8ae8-97ea-47b4-b21a-afaafbd4ef15';
  const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
    status: 200,
    data: {
      success: true,
      data: [
        {
          id,
          type: 'chat_mention',
          title: 'Mentioned in Chat',
          message: 'Example user mentioned you.',
          data: { type: 'chat_mention', project_id: 45, message_id: 64 },
          is_read: false,
          read_at: null,
          created_at: '2026-11-27T14:05:52+00:00',
        },
      ],
      meta: {
        current_page: 1,
        last_page: 1,
        per_page: 15,
        total: 1,
        unread_count: 1,
      },
    },
  });
  const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({ status: 204 });
  const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ status: 204 });
  renderScreen(<Notifications />);
  expect(
    await screen.findByRole('link', { name: 'Mentioned in Chat' }),
  ).toHaveAttribute('href', '/chats/45?message=64');
  fireEvent.click(screen.getByRole('button', { name: 'Mark as read' }));
  await waitFor(() => expect(get.mock.calls).toHaveLength(2));
  expect(patch).toHaveBeenCalledExactlyOnceWith(
    '/api/v1/notifications/' + id + '/read',
  );
  fireEvent.click(screen.getByRole('checkbox', { name: 'Unread only' }));
  fireEvent.click(
    await screen.findByRole('button', { name: 'Mark all as read' }),
  );
  await waitFor(() => expect(get.mock.calls).toHaveLength(4));
  expect(post).toHaveBeenCalledExactlyOnceWith(
    '/api/v1/notifications/mark-all-read',
  );
  expect(get).toHaveBeenLastCalledWith(
    '/api/v1/notifications',
    expect.objectContaining({
      params: { per_page: 15, page: 1, status: 'unread' },
    }),
  );
});

it('permits the same reply text in a different thread after an unconfirmed send', async () => {
  const data = [1, 2].map((id) => ({
    id,
    project_id: 45,
    message: 'Parent ' + id,
    sender: { id: 10, name: 'Example sender', avatar_url: null },
    is_edited: false,
    is_read_by_me: true,
    readers_count: 0,
    created_at: '2026-11-27T14:05:52+00:00',
  }));
  vi.spyOn(apiClient, 'get').mockImplementation(async (path) => ({
    status: 200,
    data: path.endsWith('/projects')
      ? projectList
      : {
          success: true,
          data: { data, meta: { current_page: 1, last_page: 1 } },
        },
  }));
  const post = vi
    .spyOn(apiClient, 'post')
    .mockResolvedValue({ status: 200, data: {} });
  renderChat();
  const menus = await screen.findAllByLabelText('Message actions');
  fireEvent.click(menus[0]);
  fireEvent.click(screen.getByRole('button', { name: 'Reply' }));
  const draft = screen.getByLabelText('Write a message');
  fireEvent.change(draft, { target: { value: 'Acknowledged' } });
  const send = screen.getByRole('button', { name: 'Send message' });
  fireEvent.click(send);
  await screen.findByText(translations.en.unconfirmed);
  expect(send).toBeDisabled();
  fireEvent.click(menus[1]);
  fireEvent.click(screen.getByRole('button', { name: 'Reply' }));
  expect(send).toBeEnabled();
  fireEvent.click(send);
  await waitFor(() => expect(post).toHaveBeenCalledTimes(2));
  expect(post).toHaveBeenNthCalledWith(1, '/api/v1/projects/45/messages', {
    message: 'Acknowledged',
    parent_id: 1,
  });
  expect(post).toHaveBeenNthCalledWith(2, '/api/v1/projects/45/messages', {
    message: 'Acknowledged',
    parent_id: 2,
  });
});
