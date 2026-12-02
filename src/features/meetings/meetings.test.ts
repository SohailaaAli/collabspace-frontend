import { calendarWeek, positionMeetings } from './calendar';
import { afterEach, expect, it, vi } from 'vitest';
import { apiClient } from '@/shared/api/client';
import {
  cancelMeeting,
  decodeMeetingDetail,
  decodeMeetings,
  rescheduleMeeting,
  safeJoinLink,
  scheduleMeeting,
} from './api';

const row = {
  id: 131,
  title: 'Example planning',
  meeting_date: '2026-11-27',
  start_time: '19:00:00',
  end_time: '20:00:00',
  status: 'Scheduled',
  project: { id: 45, name: 'Example project' },
  participants_count: 0,
  participants: [],
  summary: null,
  meeting_link: 'https://meet.google.com/example',
};

it('maps the verified list envelope and tests details separately', () => {
  const data = {
    data: [row],
    meta: { current_page: 1, last_page: 2, per_page: 15, total: 16 },
  };
  const page = decodeMeetings({ success: true, data });
  expect(page.data[0].participants_count).toBe(0);
  expect(page.meta.last_page).toBe(2);
  expect(() => decodeMeetingDetail({ success: true, data }, 131)).toThrow();
  expect(() =>
    decodeMeetingDetail({ success: true, data: row }, 132),
  ).toThrow();
  expect(safeJoinLink(row.meeting_link)).toBe(row.meeting_link);
  expect(safeJoinLink('https://user:secret@example.test')).toBeUndefined();
});

it('uses documented reschedule and cancel operations without sending attendee fields', async () => {
  const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ status: 204 });
  const remove = vi
    .spyOn(apiClient, 'delete')
    .mockResolvedValue({ status: 204 });
  await expect(rescheduleMeeting(131, fields())).resolves.toBe('confirmed');
  await expect(cancelMeeting(131)).resolves.toBe('confirmed');
  expect(put).toHaveBeenCalledWith('/api/v1/meetings/131', {
    title: 'Planning',
    meeting_date: '2026-11-27',
    start_time: '09:00:00',
    end_time: '10:00:00',
    meeting_link: 'https://meet.example.test/planning',
  });
  expect(remove).toHaveBeenCalledWith('/api/v1/meetings/131');
});

function fields() {
  const form = new FormData();
  Object.entries({
    title: 'Planning',
    project_id: '45',
    meeting_date: '2026-11-27',
    start_time: '09:00',
    end_time: '10:00',
    meeting_link: 'https://meet.example.test/planning',
    participants: '1',
    attendee_ids: '1',
  }).forEach(([key, value]) => form.set(key, value));
  return form;
}

afterEach(() => vi.restoreAllMocks());

it('sends only documented, non-conflicting schedule fields', async () => {
  const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ status: 201 });
  await expect(scheduleMeeting(fields())).resolves.toBe('confirmed');
  expect(post).toHaveBeenCalledWith('/api/v1/meetings', {
    title: 'Planning',
    project_id: 45,
    meeting_date: '2026-11-27',
    start_time: '09:00:00',
    end_time: '10:00:00',
    meeting_link: 'https://meet.example.test/planning',
  });
});

it.each([
  ['end_time', '09:00'],
  ['meeting_date', '2026-02-30'],
  ['meeting_link', 'javascript:alert(1)'],
  ['meeting_link', 'https://user:secret@example.test/'],
])('rejects invalid %s before sending', async (key, value) => {
  const post = vi.spyOn(apiClient, 'post');
  const form = fields();
  form.set(key, value);
  await expect(scheduleMeeting(form)).rejects.toThrow();
  expect(post).not.toHaveBeenCalled();
});

it('navigates civil weeks across year and daylight-saving boundaries', () => {
  expect(calendarWeek('2026-01-01', 0)).toEqual([
    '2025-12-29',
    '2025-12-30',
    '2025-12-31',
    '2026-01-01',
    '2026-01-02',
    '2026-01-03',
    '2026-01-04',
  ]);
  expect(calendarWeek('2026-03-29', 1)[0]).toBe('2026-03-30');
});

it('positions overlapping appointments in separate lanes and caps cards at midnight', () => {
  const day = '2026-11-27';
  const rows = [
    { id: 1, start_time: '10:15:00', end_time: '11:00:00' },
    { id: 2, start_time: '10:30:00', end_time: '11:15:00' },
    { id: 3, start_time: '23:55:00', end_time: '23:59:00' },
  ].map((row) => ({
    ...row,
    title: 'Meeting',
    status: 'Scheduled',
    meeting_date: day,
    participants_count: 0,
  }));
  expect(
    positionMeetings(rows, day).map(({ start, end, lane, width }) => [
      start,
      end,
      lane,
      width,
    ]),
  ).toEqual([
    [615, 660, 0, 2],
    [630, 675, 1, 2],
    [1435, 1440, 0, 1],
  ]);
  expect(positionMeetings(rows, '2026-11-28')).toEqual([]);
  expect(positionMeetings(rows.slice(0, 1), day, 52)[0]).toMatchObject({
    start: 615,
    end: 667,
  });
});
