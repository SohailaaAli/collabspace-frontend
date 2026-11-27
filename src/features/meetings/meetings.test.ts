import { afterEach, expect, it, vi } from 'vitest';
import { apiClient } from '@/shared/api/client';
import { scheduleMeeting } from './api';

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
