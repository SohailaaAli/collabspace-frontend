import { calendarWeek, positionMeetings } from './calendar';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/shared/ui';
import { avatarSource } from '@/features/auth/profile';
import { z } from 'zod';
import { ProjectPicker } from '@/features/projects/ProjectPicker';
import { resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { isAxiosError } from 'axios';
import { Button, Card, Input, Modal, Select } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import {
  meetingPeriod,
  meetingPeriods,
  scheduleMeeting,
  useMeetings,
  useMeeting,
  safeJoinLink,
  rescheduleMeeting,
  cancelMeeting,
} from './api';
import type { Meeting } from './api';
import styles from './meetings.module.css';
const invalidations = [
  ['meetings'],
  ['projects'],
  ['notifications'],
  ['dashboard'],
];

export function Meetings() {
  const { t, locale } = useLocale();
  const [page, setPage] = useState(1);
  const [calendar, setCalendar] = useState(true);
  const [selected, setSelected] = useState<Meeting>();
  const [filters, setFilters] = useState<{
    project?: number;
    period?: (typeof meetingPeriods)[number];
  }>({});
  const query = useMeetings(
    filters.project,
    filters.period,
    calendar ? 1 : page,
    calendar,
  );
  const rows = !query.isError ? query.data?.data : undefined;
  const meta = !query.isError ? query.data?.meta : undefined;
  const days = [...new Set(rows?.map((row) => row.meeting_date))].sort();
  const numbers = new Intl.NumberFormat(locale);
  return (
    <section className={styles.workspace}>
      <header className={styles.header}>
        <h1>{t('Meetings')}</h1>
        <ResourceMutation
          title={t('addMeeting')}
          submitLabel={t('addMeeting')}
          wide
          action={scheduleMeeting}
          invalidate={invalidations}
          validationMessage={t('meetingValidation')}
          fields={
            <>
              <Input name="title" label={t('meetingSubject')} required />
              <ProjectPicker required />
              <div className={styles.schedule}>
                <Input
                  name="meeting_date"
                  label={t('meetingDate')}
                  type="date"
                  required
                />
                <Input
                  name="start_time"
                  label={t('meetingStart')}
                  type="time"
                  required
                />
                <Input
                  name="end_time"
                  label={t('meetingEnd')}
                  type="time"
                  required
                />
              </div>
              <Input
                name="meeting_link"
                label={t('meetingLink')}
                type="url"
                dir="ltr"
              />
              <Input name="description" label={t('description')} />
            </>
          }
        />
      </header>
      <details className={styles.filterDisclosure}>
        <summary>{t('taskFilters')}</summary>{' '}
        <form
          className={styles.filters}
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            const data = new FormData(event.currentTarget);
            setFilters({
              project: resourceId.safeParse(data.get('project_id')).data,
              period: meetingPeriod.safeParse(data.get('period')).data,
            });
          }}
        >
          <ProjectPicker />
          <Select variant="compact" name="period" label={t('meetingPeriod')}>
            <option value="">{t('allMeetings')}</option>
            {meetingPeriods.map((period) => (
              <option key={period} value={period}>
                {t(
                  period === 'today'
                    ? 'meetingsToday'
                    : period === 'past'
                      ? 'meetingsPast'
                      : 'meetingsUpcoming',
                )}
              </option>
            ))}
          </Select>
          <Button type="submit" variant="outline">
            {t('apply')}
          </Button>
        </form>
      </details>
      {query.isSuccess ? (
        <>
          <div className={styles.views}>
            <Button
              variant="outline"
              aria-pressed={calendar}
              onClick={() => setCalendar(true)}
            >
              {t('meetingCalendar')}
            </Button>
            <Button
              variant="outline"
              aria-pressed={!calendar}
              onClick={() => setCalendar(false)}
            >
              {t('meetingList')}
            </Button>
          </div>
          {calendar ? (
            <WeekGrid rows={rows ?? []} select={setSelected} />
          ) : (
            <div className={styles.list}>
              {days.map((day) => (
                <section
                  key={day}
                  className={styles.day}
                  aria-label={formatDay(day, locale)}
                >
                  <h2>{formatDay(day, locale)}</h2>
                  {(rows ?? [])
                    .filter((row) => row.meeting_date === day)
                    .sort((a, b) => a.start_time.localeCompare(b.start_time))
                    .map((row) => (
                      <Card key={row.id} className={styles.entry}>
                        <button
                          className={styles.title}
                          type="button"
                          onClick={() => setSelected(row)}
                        >
                          <bdi>{row.title}</bdi>
                        </button>
                        <MeetingFacts meeting={row} />
                      </Card>
                    ))}
                </section>
              ))}
            </div>
          )}
        </>
      ) : (
        <Card className={styles.agenda}>
          <ResourceFeedback
            query={{ ...query, data: 'empty' }}
            unavailable="meetingsUnavailable"
          />
        </Card>
      )}
      {meta && !calendar && (
        <div className={styles.header}>
          <Button
            variant="outline"
            disabled={query.isFetching || meta.current_page <= 1}
            onClick={() =>
              setPage(Math.min(meta.last_page, meta.current_page - 1))
            }
          >
            {t('previous')}
          </Button>
          <span>
            {t('pageNumber')} {numbers.format(meta.current_page)} /{' '}
            {numbers.format(meta.last_page)}
          </span>
          <Button
            variant="outline"
            disabled={query.isFetching || meta.current_page >= meta.last_page}
            onClick={() => setPage(meta.current_page + 1)}
          >
            {t('next')}
          </Button>
        </div>
      )}
      {selected && (
        <MeetingDetails
          key={selected.id}
          snapshot={selected}
          onClose={() => setSelected(undefined)}
        />
      )}
    </section>
  );
}

function formatDay(day: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(day));
}

const participant = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  avatar_url: z.string().nullish(),
});
function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function WeekGrid({
  rows,
  select,
}: {
  rows: Meeting[];
  select: (row: Meeting) => void;
}) {
  const { t, locale } = useLocale();
  const [offset, setOffset] = useState(0);
  const now = new Date();
  const today = dateKey(now);
  const days = calendarWeek(today, offset);
  const time = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  });
  const dayLabel = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = viewport.current;
    const first = node?.querySelector<HTMLElement>('[data-hour="0"]');
    const opening = node?.querySelector<HTMLElement>('[data-hour="9"]');
    if (node && first && opening)
      node.scrollTop = opening.offsetTop - first.offsetTop;
  }, []);
  return (
    <>
      <nav className={styles.views} aria-label={t('meetingCalendar')}>
        <Button
          variant="secondary"
          iconOnly
          aria-label={t('previous')}
          onClick={() => setOffset((value) => value - 1)}
        >
          <span className={styles.weekArrow} aria-hidden="true">
            &lsaquo;
          </span>
        </Button>
        <strong aria-live="polite">
          {formatDay(days[0], locale)} – {formatDay(days[6], locale)}
        </strong>
        <Button
          variant="secondary"
          iconOnly
          aria-label={t('next')}
          onClick={() => setOffset((value) => value + 1)}
        >
          <span className={styles.weekArrow} aria-hidden="true">
            &rsaquo;
          </span>
        </Button>
        <Button variant="outline" onClick={() => setOffset(0)}>
          {t('calendarThisWeek')}
        </Button>
      </nav>
      <div
        className={styles.weekViewport}
        ref={viewport}
        tabIndex={0}
        role="region"
        aria-label={t('meetingCalendar')}
      >
        <table className={styles.week}>
          <thead>
            <tr>
              <th scope="col">{t('calendarTime')}</th>
              {days.map((day) => (
                <th
                  scope="col"
                  key={day}
                  data-today={day === today || undefined}
                >
                  {dayLabel.format(new Date(day))}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 24 }, (_, hour) => (
              <tr key={hour} data-hour={hour}>
                <th scope="row">
                  {time.format(new Date(Date.UTC(2000, 0, 1, hour)))}
                </th>
                {days.map((day) => (
                  <td key={day} data-today={day === today || undefined}>
                    {hour === 0 && (
                      <div className={styles.positioning}>
                        {positionMeetings(rows, day).map(
                          ({ row, start, end, lane, width }) => (
                            <div
                              className={styles.positioned}
                              data-narrow={width > 1 || undefined}
                              key={row.id}
                              style={{
                                insetBlockStart:
                                  'calc(var(--hour-height) * ' +
                                  start / 60 +
                                  ')',
                                blockSize:
                                  'calc(var(--hour-height) * ' +
                                  (end - start) / 60 +
                                  ')',
                                insetInlineStart: (100 * lane) / width + '%',
                                inlineSize: 100 / width + '%',
                              }}
                            >
                              <WeekMeeting
                                row={row}
                                select={select}
                                time={time}
                              />
                            </div>
                          ),
                        )}
                      </div>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
function WeekMeeting({
  row,
  select,
  time,
}: {
  row: Meeting;
  select: (row: Meeting) => void;
  time: Intl.DateTimeFormat;
}) {
  const { t, locale } = useLocale();
  const link = safeJoinLink(row.meeting_link);
  const people = (row.participants ?? []).slice(0, 3).flatMap((value) => {
    const member = participant.safeParse(value);
    return member.success ? [member.data] : [];
  });
  return (
    <article className={styles.compact}>
      <button
        type="button"
        className={styles.title}
        onClick={() => select(row)}
      >
        <bdi>{row.title}</bdi>
      </button>
      <small>
        {[row.start_time, row.end_time]
          .map((value) => time.format(new Date('2000-01-01T' + value + 'Z')))
          .join(' – ')}
      </small>
      <div className={styles.cardFooter}>
        <div className={styles.avatars} aria-label={t('meetingParticipants')}>
          {people.map((person) => (
            <Avatar
              key={person.id}
              name={person.name}
              src={avatarSource(person.avatar_url ?? null)}
              size="small"
            />
          ))}
          {row.participants_count > people.length && (
            <small>
              +
              {new Intl.NumberFormat(locale).format(
                row.participants_count - people.length,
              )}
            </small>
          )}
        </div>
        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer">
            {t('joinMeeting')}
          </a>
        )}
      </div>
    </article>
  );
}
function MeetingFacts({ meeting }: { meeting: Meeting }) {
  const { t, locale } = useLocale();
  const clock = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  });
  const link = safeJoinLink(meeting.meeting_link);
  return (
    <>
      {meeting.project && <bdi>{meeting.project.name}</bdi>}
      <time dateTime={meeting.meeting_date}>
        {formatDay(meeting.meeting_date, locale)}
      </time>
      <bdi>
        {[meeting.start_time, meeting.end_time]
          .map((value) => clock.format(new Date('2000-01-01T' + value + 'Z')))
          .join(' – ')}
      </bdi>
      <span>
        {meeting.status === 'Scheduled'
          ? t('meetingScheduled')
          : meeting.status}
      </span>
      <span>
        {t('meetingParticipants')}{' '}
        {new Intl.NumberFormat(locale).format(meeting.participants_count)}
      </span>
      {link && (
        <a href={link} target="_blank" rel="noopener noreferrer">
          {t('joinMeeting')}
        </a>
      )}
    </>
  );
}

function MeetingDetails({
  snapshot,
  onClose,
}: {
  snapshot: Meeting;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const detail = useMeeting(snapshot.id);
  const status = isAxiosError(detail.error)
    ? detail.error.response?.status
    : undefined;
  const blocked = status === 401 || status === 403 || status === 404;
  const meeting = detail.data ?? snapshot;
  return (
    <Modal title={meeting.title} open onClose={onClose}>
      {blocked ? (
        <ResourceFeedback query={{ ...detail, data: undefined }} />
      ) : (
        <>
          <div className={styles.entry}>
            <MeetingFacts meeting={meeting} />
            {meeting.description && <p dir="auto">{meeting.description}</p>}
          </div>
          {detail.isPending && <p role="status">{t('working')}</p>}
          {!detail.isPending && (
            <div className={styles.views}>
              <ResourceMutation
                title={t('rescheduleMeeting')}
                destructive
                invalidate={invalidations}
                validationMessage={t('meetingValidation')}
                fields={
                  <>
                    <Input
                      name="title"
                      label={t('meetingSubject')}
                      defaultValue={meeting.title}
                      required
                    />
                    <Input
                      name="meeting_date"
                      label={t('meetingDate')}
                      type="date"
                      defaultValue={meeting.meeting_date}
                      required
                    />
                    <Input
                      name="start_time"
                      label={t('meetingStart')}
                      type="time"
                      step={1}
                      defaultValue={meeting.start_time}
                      required
                    />
                    <Input
                      name="end_time"
                      label={t('meetingEnd')}
                      type="time"
                      step={1}
                      defaultValue={meeting.end_time}
                      required
                    />
                    <Input
                      name="meeting_link"
                      label={t('meetingLink')}
                      type="url"
                      defaultValue={safeJoinLink(meeting.meeting_link)}
                    />
                  </>
                }
                action={async (fields) => {
                  const result = await rescheduleMeeting(meeting.id, fields);
                  if (result === 'confirmed') onClose();
                  return result;
                }}
              />
              <ResourceMutation
                title={t('cancelMeeting')}
                destructive
                invalidate={invalidations}
                fields={<bdi>{meeting.title}</bdi>}
                action={async () => {
                  const result = await cancelMeeting(meeting.id);
                  if (result === 'confirmed') onClose();
                  return result;
                }}
              />
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
