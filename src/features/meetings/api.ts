import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiClient } from '@/shared/api/client';
import { mutationResult, resourceId } from '@/shared/api/resource';

export const meetingPeriods = ['upcoming', 'today', 'past'] as const;
export const meetingPeriod = z.enum(meetingPeriods);
const time = z.iso.time({ precision: 0 });
const meetingLink = z.url().refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
});

const schedule = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().optional(),
  meeting_date: z.iso.date(),
  start_time: time,
  end_time: time,
  meeting_link: meetingLink.optional(),
});
const ordered = (value: { start_time: string; end_time: string }) =>
  value.end_time > value.start_time;
export const meetingInput = schedule
  .extend({ project_id: resourceId })
  .refine(ordered);
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const idSchema = count.min(1);
const row = z.object({
  id: idSchema,
  title: z.string().min(1),
  description: z.string().nullish(),
  meeting_date: z.iso.date(),
  start_time: time,
  end_time: time,
  meeting_link: z.string().nullish(),
  status: z.string(),
  project: z.object({ id: idSchema, name: z.string() }).nullish(),
  participants_count: count,
  participants: z.array(z.unknown()).optional(),
});
const pageSchema = z.object({
  success: z.literal(true),
  data: z.object({
    data: z.array(row),
    meta: z.object({
      current_page: idSchema,
      last_page: idSchema,
      per_page: idSchema,
      total: count,
    }),
  }),
});
export type Meeting = z.infer<typeof row>;
export function decodeMeetings(value: unknown) {
  return pageSchema.parse(value).data;
}
export function safeJoinLink(value: string | null | undefined) {
  return meetingLink.safeParse(value).data;
}

export function decodeMeetingDetail(value: unknown, id: number) {
  const detail = z
    .object({ success: z.literal(true), data: row })
    .parse(value).data;
  if (detail.id !== id) throw new Error('Unexpected meeting identity');
  return detail;
}
const meetingPath = (id: number) => '/api/v1/meetings/' + idSchema.parse(id);
export function useMeeting(id: number) {
  return useQuery({
    queryKey: ['meetings', 'detail', id],
    retry: false,
    queryFn: async ({ signal }) =>
      decodeMeetingDetail(
        (await apiClient.get<unknown>(meetingPath(id), { signal })).data,
        id,
      ),
  });
}

export function useMeetings(
  project?: number,
  period?: z.infer<typeof meetingPeriod>,
  page = 1,
  calendar = false,
) {
  const params = {
    project_id: project,
    time_filter: period,
    per_page: 15,
    page,
  };
  return useQuery({
    queryKey: ['meetings', params, calendar],
    retry: false,
    queryFn: async ({ signal }) => {
      const result = await apiClient.get<unknown>('/api/v1/meetings', {
        signal,
        params,
      });
      if (result.status === 204) return null;
      const first = decodeMeetings(result.data);
      if (!calendar) return first;
      const rows = new Map(first.data.map((meeting) => [meeting.id, meeting]));
      for (let next = 2; next <= first.meta.last_page; next++) {
        const response = await apiClient.get<unknown>('/api/v1/meetings', {
          signal,
          params: { ...params, page: next },
        });
        if (response.status === 204) break;
        const decoded = decodeMeetings(response.data);
        if (decoded.meta.current_page !== next)
          throw new Error('Unexpected meeting page');
        for (const meeting of decoded.data) rows.set(meeting.id, meeting);
      }
      return { ...first, data: [...rows.values()] };
    },
  });
}

function scheduleFields(fields: FormData) {
  function seconds(value: FormDataEntryValue | null) {
    return typeof value === 'string' && /^\d{2}:\d{2}$/.test(value)
      ? value + ':00'
      : value;
  }
  return {
    ...Object.fromEntries(fields),
    description: fields.get('description') || undefined,
    meeting_link: fields.get('meeting_link') || undefined,
    start_time: seconds(fields.get('start_time')),
    end_time: seconds(fields.get('end_time')),
  };
}
export async function scheduleMeeting(fields: FormData) {
  const payload = meetingInput.parse(scheduleFields(fields));
  return mutationResult(
    await apiClient.post<unknown>('/api/v1/meetings', payload),
  );
}
export async function rescheduleMeeting(id: number, fields: FormData) {
  const payload = schedule
    .omit({ description: true })
    .refine(ordered)
    .parse(scheduleFields(fields));
  return mutationResult(await apiClient.put<unknown>(meetingPath(id), payload));
}
export async function cancelMeeting(id: number) {
  return mutationResult(await apiClient.delete<unknown>(meetingPath(id)));
}
