import '@testing-library/jest-dom/vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MeetingCard } from './MeetingCard';
import type { Meeting } from './api';

const time = new Intl.DateTimeFormat('en', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'UTC',
});
const fixture: Meeting = {
  id: 1,
  title: 'Design review',
  meeting_date: '2026-12-02',
  start_time: '09:00:00',
  end_time: '09:30:00',
  status: 'Scheduled',
  participants_count: 0,
  meeting_link: null,
};
const people = [
  { id: 1, name: 'Alex Example', avatar_url: null },
  { id: 2, name: 'Lee Example' },
  { id: 3, name: 'Sam Example' },
];
afterEach(cleanup);

it.each([
  { participants: [], count: 0, avatars: 0, extra: '0' },
  { participants: undefined, count: 7, avatars: 0, extra: '7' },
  { participants: people.slice(0, 1), count: 1, avatars: 1, extra: undefined },
  { participants: people, count: 5, avatars: 2, extra: '+3' },
])(
  'keeps the same calendar card with $count participants',
  ({ participants, count, avatars, extra }) => {
    const meeting = { ...fixture, participants, participants_count: count };
    const select = vi.fn();
    render(<MeetingCard meeting={meeting} select={select} time={time} />);
    const card = screen.getByRole('article');
    const group = within(card).getByRole('group', {
      name: 'Participants ' + count,
    });
    expect(within(group).queryAllByRole('img')).toHaveLength(avatars);
    if (extra)
      expect(within(group).getAllByText(extra).length).toBeGreaterThan(0);
    expect(within(card).getByText(/9:00.*9:30/)).toBeVisible();
    expect(
      within(card).getByRole('button', { name: 'Meeting link unavailable' }),
    ).toBeDisabled();
    fireEvent.click(within(card).getByRole('button', { name: fixture.title }));
    expect(select).toHaveBeenCalledWith(meeting);
  },
);

it.each([
  { href: 'https://meet.example.test/design', enabled: true },
  { href: 'javascript:alert(1)', enabled: false },
])(
  'uses the verified safe Join action when enabled is $enabled',
  ({ href, enabled }) => {
    render(
      <MeetingCard
        meeting={{ ...fixture, meeting_link: href }}
        select={vi.fn()}
        time={time}
      />,
    );
    if (enabled) {
      const join = screen.getByRole('link', { name: 'Join meeting' });
      expect(join).toHaveAttribute('href', href);
      expect(join).toHaveAttribute('rel', 'noopener noreferrer');
    } else {
      expect(
        screen.getByRole('button', { name: 'Meeting link unavailable' }),
      ).toBeDisabled();
    }
  },
);
