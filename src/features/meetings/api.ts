import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiClient } from '@/shared/api/client';
import {
  mutationResult,
  readResource,
  resourceId,
} from '@/shared/api/resource';

export const meetingPeriods = ['upcoming', 'today', 'past'] as const;
export const meetingPeriod = z.enum(meetingPeriods);
const time = z.iso.time({ precision: 0 });
const meetingLink = z.url().refine((value) => {
  const url = new URL(value);
  return url.protocol === 'https:' && !url.username && !url.password;
});

export const meetingInput = z
  .object({
    project_id: resourceId,
    title: z.string().trim().min(1),
    description: z.string().trim().optional(),
    meeting_date: z.iso.date(),
    start_time: time,
    end_time: time,
    meeting_link: meetingLink.optional(),
  })
  .refine((value) => value.end_time > value.start_time);

export function useMeetings(
  project?: number,
  period?: z.infer<typeof meetingPeriod>,
) {
  const params = { project_id: project, time_filter: period, per_page: 15 };
  return useQuery({
    queryKey: ['meetings', params],
    retry: false,
    queryFn: ({ signal }) => readResource('/api/v1/meetings', signal, params),
  });
}

export async function scheduleMeeting(fields: FormData) {
  function seconds(value: FormDataEntryValue | null) {
    return typeof value === 'string' && /^\d{2}:\d{2}$/.test(value)
      ? value + ':00'
      : value;
  }
  const payload = meetingInput.parse({
    ...Object.fromEntries(fields),
    description: fields.get('description') || undefined,
    meeting_link: fields.get('meeting_link') || undefined,
    start_time: seconds(fields.get('start_time')),
    end_time: seconds(fields.get('end_time')),
  });
  return mutationResult(
    await apiClient.post<unknown>('/api/v1/meetings', payload),
  );
}
