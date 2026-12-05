import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link, NavLink, useLocation } from 'react-router';
import { z } from 'zod';
import { avatarSource } from '@/features/auth/profile';
import { useSession } from '@/features/auth/session-context';
import { FileGrid } from '@/features/files/ProjectFiles';
import { forbidden, recoverable } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Avatar, Button, Card, Input } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import userIcon from '@/assets/user.svg';
import emailIcon from '@/assets/email.svg';
import saveIcon from '@/assets/check.svg';
import projectIcon from './completed.svg';
import settingsIcon from './profile-gear.svg';
import editIcon from './profile-edit.svg';
import calendarIcon from './hours.svg';
import {
  removeAvatar,
  updateProfile,
  useMyFiles,
  useMyTasks,
  validateAvatar,
} from './api';
import styles from './profile.module.css';
import { readProfileStats } from './model';
import { PasswordSettings } from './PasswordSettings';

const named = z.object({ id: z.number().int().positive(), name: z.string() });
function text(value: unknown) {
  return typeof value === 'string' ? value : '';
}

export function Profile() {
  const { t, locale } = useLocale();
  const { profile } = useSession();
  const path = useLocation().pathname;
  const avatarInput = useRef<HTMLInputElement>(null);
  const user = profile?.user;
  if (!profile || !user) return null;
  const settings = path.endsWith('/settings');
  const date = z.iso.datetime({ offset: true }).safeParse(user.created_at);
  const stats = readProfileStats(profile.stats);
  const number = new Intl.NumberFormat(locale);
  return (
    <section className={styles.page} data-settings={settings || undefined}>
      <header className={styles.header}>
        <div className={styles.identity}>
          <div className={styles.avatar}>
            <Avatar name={user.name} src={avatarSource(user.avatar_url)} />
            {settings ? (
              <button
                type="button"
                className={styles.settingsIcon}
                aria-label={t('profileAvatar')}
                onClick={() => avatarInput.current?.click()}
              >
                <img src={editIcon} alt="" />
              </button>
            ) : (
              <Link
                className={styles.settingsIcon}
                to="/profile/settings"
                aria-label={t('profileSettings')}
              >
                <img src={settingsIcon} alt="" />
              </Link>
            )}
          </div>
          <div>
            <h1>
              <bdi>{user.name}</bdi>
            </h1>
            {!settings && (
              <p>
                <bdi>{text(user.job_title)}</bdi>
                {date.success && (
                  <>
                    {' '}
                    ·{' '}
                    <time dateTime={date.data}>
                      {new Intl.DateTimeFormat(locale, {
                        month: 'short',
                        year: 'numeric',
                      }).format(new Date(date.data))}
                    </time>
                  </>
                )}
              </p>
            )}
          </div>
        </div>
        {!settings && (
          <div className={styles.metrics}>
            {(
              [
                ['completedTasks', projectIcon, stats.completed],
                ['profileHours', calendarIcon, stats.hours],
              ] as const
            ).map(([key, icon, value]) => (
              <Card key={key} className={styles.metric}>
                <div>
                  {t(key)}
                  <strong
                    aria-label={
                      value === undefined ? t('profileUnavailable') : undefined
                    }
                  >
                    {value === undefined ? '—' : number.format(value)}
                  </strong>
                  {key === 'completedTasks' && stats.total !== undefined && (
                    <small>
                      {t('profileTaskTotal') + ' ' + number.format(stats.total)}
                    </small>
                  )}
                </div>
                <span
                  className={styles.metricIcon}
                  data-hours={key === 'profileHours' || undefined}
                >
                  <img alt="" src={icon} />
                </span>
              </Card>
            ))}
          </div>
        )}
      </header>
      {settings ? (
        <ProfileSettings key={user.id} avatarInput={avatarInput} />
      ) : (
        <>
          <nav className={styles.tabs} aria-label={t('profileTitle')}>
            <NavLink to="/profile" end>
              {t('overview')}
            </NavLink>
            <NavLink to="/profile/tasks">{t('Tasks')}</NavLink>
            <NavLink to="/profile/files">{t('projectFiles')}</NavLink>
          </nav>
          {path.endsWith('/tasks') ? (
            <MyTasks />
          ) : path.endsWith('/files') ? (
            <MyFiles />
          ) : (
            <div className={styles.overview}>
              <section>
                <h2>{t('profileAbout')}</h2>
                <p dir="auto">
                  {typeof user.bio === 'string'
                    ? user.bio.trim() || t('noEntries')
                    : t('profileUnavailable')}
                </p>
              </section>
              <section>
                <h2>{t('recentActivity')}</h2>
                <p>
                  {Array.isArray(profile.recent_activities) &&
                  !profile.recent_activities.length
                    ? t('noEntries')
                    : t('profileUnavailable')}
                </p>
              </section>
              <NamedList title={t('projectTeams')} value={profile.teams} />
              <NamedList
                title={t('Projects')}
                value={profile.projects}
                projects
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}

function NamedList({
  title,
  value,
  projects,
}: {
  title: string;
  value: unknown;
  projects?: boolean;
}) {
  const { t } = useLocale();
  const entries = z.array(named).safeParse(value);
  return (
    <section>
      <h2>{title}</h2>
      {entries.success && entries.data.length > 0 ? (
        <ul>
          {entries.data.map((item) => (
            <li key={item.id}>
              {projects ? (
                <Link to={'/projects/' + item.id}>
                  <bdi>{item.name}</bdi>
                  {entries.data.some(
                    (other) => other.id !== item.id && other.name === item.name,
                  ) && (
                    <small>
                      <bdi> #{item.id}</bdi>
                    </small>
                  )}
                </Link>
              ) : (
                <bdi>{item.name}</bdi>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>{t(entries.success ? 'noEntries' : 'profileUnavailable')}</p>
      )}
    </section>
  );
}

function ProfileSettings({
  avatarInput,
}: {
  avatarInput: RefObject<HTMLInputElement | null>;
}) {
  const { t } = useLocale();
  const { profile, refreshProfile } = useSession();
  const user = profile!.user;
  const [avatar, setAvatar] = useState<File>();
  const [preview, setPreview] = useState<{ file: File; url?: string }>();
  useEffect(() => {
    if (!avatar) return;
    let active = true;
    let url: string | undefined;
    void validateAvatar(avatar).then(
      () => {
        if (!active) return;
        url = URL.createObjectURL(avatar);
        setPreview({ file: avatar, url });
      },
      () => {
        if (active) setPreview({ file: avatar });
      },
    );
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [avatar]);
  const currentPreview =
    avatar && preview?.file === avatar ? preview : undefined;
  const invalidAvatar = !!currentPreview && !currentPreview.url;
  const refresh = useMutation({ mutationFn: async () => refreshProfile?.() });
  const mutation = useMutation({
    mutationFn: (data: FormData | null) =>
      data ? updateProfile(data) : removeAvatar(),
    onSuccess: (result) => {
      if (result !== 'confirmed') return;
      if (avatarInput.current) avatarInput.current.value = '';
      setAvatar(undefined);
      refresh.mutate();
    },
  });
  const busy = mutation.isPending || refresh.isPending;
  return (
    <div className={styles.settings}>
      <form
        onReset={() => {
          setAvatar(undefined);
          mutation.reset();
        }}
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy && (!avatar || currentPreview?.url))
            mutation.mutate(new FormData(event.currentTarget));
        }}
      >
        <fieldset disabled={busy} className={styles.groups}>
          <div className={styles.group}>
            <h2>{t('profilePersonal')}</h2>
            <Card className={styles.fields}>
              <Input
                label={t('name')}
                labelStyle="stacked"
                startIcon={<img src={userIcon} alt="" />}
                name="name"
                defaultValue={user.name}
                required
                maxLength={255}
              />
              <Input
                label={t('email')}
                labelStyle="stacked"
                startIcon={<img src={emailIcon} alt="" />}
                value={user.email}
                readOnly
                type="email"
              />
              <Input
                label={t('profilePhone')}
                labelStyle="stacked"
                name="phone"
                defaultValue={text(user.phone)}
                type="tel"
              />
              <Input
                label={t('status')}
                labelStyle="stacked"
                value={
                  user.status === 'active' || user.status === 'inactive'
                    ? t(user.status)
                    : String(user.status ?? '')
                }
                readOnly
              />
              <input
                ref={avatarInput}
                name="avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={(event) => setAvatar(event.currentTarget.files?.[0])}
              />
              <div className={styles.avatarEditor}>
                <div className={styles.avatar}>
                  <Avatar
                    name={user.name}
                    src={currentPreview?.url ?? avatarSource(user.avatar_url)}
                  />
                </div>
                <div className={styles.avatarDetails}>
                  <p>{t('profileAvatarLimits')}</p>
                  {avatar && (
                    <p className={styles.filename}>
                      <bdi>{avatar.name}</bdi>
                    </p>
                  )}
                  <div className={styles.avatarActions}>
                    <Button
                      variant="outline"
                      onClick={() => avatarInput.current?.click()}
                    >
                      {t('profileChooseAvatar')}
                    </Button>
                    {avatar && (
                      <>
                        {invalidAvatar && (
                          <p role="alert">{t('profileAvatarLimits')}</p>
                        )}
                        <Button
                          variant="outline"
                          onClick={() => {
                            if (avatarInput.current)
                              avatarInput.current.value = '';
                            setAvatar(undefined);
                          }}
                        >
                          {t('profileClearAvatarSelection')}
                        </Button>
                      </>
                    )}
                    {user.avatar_url && (
                      <Button
                        variant="outline"
                        disabled={!!avatar}
                        onClick={() => mutation.mutate(null)}
                      >
                        {t('profileRemoveAvatar')}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          </div>
          <div className={styles.group}>
            <h2>{t('profileExperience')}</h2>
            <Card className={styles.fields}>
              <Input
                label={t('userJobTitle')}
                labelStyle="stacked"
                name="job_title"
                defaultValue={text(user.job_title)}
              />
              <Input
                label={t('userExperience')}
                labelStyle="stacked"
                name="years_of_experience"
                defaultValue={String(user.years_of_experience ?? '')}
                type="number"
                min={0}
                step={1}
              />
            </Card>
          </div>
          <div className={styles.save}>
            <Button type="reset" variant="outline">
              {t('profileCancel')}
            </Button>
            <Button
              type="submit"
              endIcon={<img src={saveIcon} alt="" />}
              disabled={!!avatar && !currentPreview?.url}
            >
              {t(busy ? 'working' : 'profileSave')}
            </Button>
          </div>
        </fieldset>
      </form>
      {mutation.isError && (
        <p role="alert">
          {t(
            forbidden(mutation.error)
              ? 'accessDenied'
              : mutation.error instanceof z.ZodError
                ? 'checkDetails'
                : 'mutationFailed',
          )}
        </p>
      )}
      {mutation.isSuccess && (
        <p role="status">
          {t(
            mutation.data === 'confirmed'
              ? 'profileSaved'
              : 'profileUnavailable',
          )}
        </p>
      )}
      {refresh.isError && (
        <div>
          <p role="alert">{t('profileRefreshFailed')}</p>
          {recoverable(refresh.error) && (
            <Button variant="outline" onClick={() => refresh.mutate()}>
              {t('retry')}
            </Button>
          )}
        </div>
      )}
      <PasswordSettings />
    </div>
  );
}

function MyTasks() {
  const { t, locale } = useLocale();
  const query = useMyTasks();
  const tasks = query.isError ? [] : (query.data?.tasks ?? []);
  const number = new Intl.NumberFormat(locale);
  return (
    <div className={styles.taskGroups}>
      {([false, true] as const).map((done) => {
        const rows = tasks.filter(
          (task) => (task.status === 'Completed') === done,
        );
        return (
          <Card key={String(done)} className={styles.taskCard} data-done={done}>
            <header>
              <h2>{t(done ? 'Completed' : 'pendingTasks')}</h2>
              {query.isSuccess && !query.data.incomplete && (
                <span>{number.format(rows.length)}</span>
              )}
            </header>
            {rows.length > 0 && (
              <ul>
                {rows.map((task) => (
                  <li key={task.id}>
                    <Link to={'/tasks?task=' + task.id}>
                      <bdi>{task.name}</bdi>
                    </Link>
                    <span>{t(task.status)}</span>
                  </li>
                ))}
              </ul>
            )}
            {(rows.length === 0 || query.data?.incomplete) && (
              <ResourceFeedback
                query={{
                  ...query,
                  data: query.data?.incomplete ? 'unmapped' : 'empty',
                }}
                unavailable="profileUnavailable"
              />
            )}
          </Card>
        );
      })}
    </div>
  );
}

function MyFiles() {
  const query = useMyFiles();
  const rows = query.isError ? [] : (query.data?.rows ?? []);
  return rows.length ? (
    <FileGrid rows={rows} />
  ) : (
    <ResourceFeedback
      query={{ ...query, data: query.data?.incomplete ? 'unmapped' : 'empty' }}
      unavailable="profileUnavailable"
    />
  );
}
