import { z } from 'zod';
import { avatarSource } from '@/features/auth/profile';
import { useLocale } from '@/shared/locale';
import { Avatar } from '@/shared/ui';
import add from '@/assets/add.svg';
import { safeJoinLink } from './api';
import type { Meeting } from './api';
import styles from './meetings.module.css';

const participant = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  avatar_url: z.string().nullish(),
});

export function MeetingParticipants({
  meeting,
}: {
  meeting: Pick<Meeting, 'participants'> &
    Partial<Pick<Meeting, 'participants_count'>>;
}) {
  const { locale, t } = useLocale();
  const format = new Intl.NumberFormat(locale);
  const people = new Map(
    (meeting.participants ?? []).flatMap((value) => {
      const parsed = participant.safeParse(value);
      return parsed.success ? [[parsed.data.id, parsed.data] as const] : [];
    }),
  );
  const visible = [...people.values()].slice(0, 2);
  const total = Math.max(
    meeting.participants_count ?? meeting.participants?.length ?? 0,
    people.size,
  );
  const count = format.format(total);
  return (
    <div
      className={styles.participants}
      role="group"
      aria-label={t('meetingParticipants') + ' ' + count}
    >
      <div className={styles.avatars}>
        {visible.map((person) => (
          <span key={person.id} title={person.name}>
            <Avatar
              name={person.name}
              src={avatarSource(person.avatar_url ?? null)}
              size="small"
            />
          </span>
        ))}
        {total > visible.length && visible.length > 0 && (
          <bdi className={styles.participantCount}>
            +{format.format(total - visible.length)}
          </bdi>
        )}
        {visible.length === 0 && (
          <bdi className={styles.participantCount}>{count}</bdi>
        )}
      </div>
      <bdi className={styles.narrowCount} aria-hidden="true">
        {count}
      </bdi>
    </div>
  );
}

export function JoinMeeting({
  meeting,
}: {
  meeting: Pick<Meeting, 'meeting_link'>;
}) {
  const { t } = useLocale();
  const link = safeJoinLink(meeting.meeting_link);
  const content = (
    <>
      <span>{t('joinMeetingShort')}</span>
      <img src={add} alt="" />
    </>
  );
  return link ? (
    <a
      className={styles.join}
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('joinMeeting')}
    >
      {content}
    </a>
  ) : (
    <button
      type="button"
      className={styles.join}
      disabled
      aria-label={t('meetingJoinUnavailable')}
      title={t('meetingJoinUnavailable')}
    >
      {content}
    </button>
  );
}

export function MeetingCard({
  meeting,
  select,
  time,
}: {
  meeting: Meeting;
  select: (meeting: Meeting) => void;
  time: Intl.DateTimeFormat;
}) {
  const start = new Date('2000-01-01T' + meeting.start_time + 'Z');
  const end = new Date('2000-01-01T' + meeting.end_time + 'Z');
  return (
    <article className={styles.compact}>
      <button
        type="button"
        className={styles.title}
        title={meeting.title}
        onClick={() => select(meeting)}
      >
        <bdi>{meeting.title}</bdi>
      </button>
      <bdi className={styles.eventTime}>
        {end >= start
          ? time.formatRange(start, end)
          : `${time.format(start)} \u2013 ${time.format(end)}`}
      </bdi>
      <div className={styles.cardFooter}>
        <MeetingParticipants meeting={meeting} />
        <JoinMeeting meeting={meeting} />
      </div>
    </article>
  );
}
