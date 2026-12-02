import { Select } from '@/shared/ui';
import { dashboardRows, decodeDashboardRows, timelinePoints } from './api';
import { downloadFile } from '@/features/files/api';
import { avatarSource } from '@/features/auth/profile';
import { taskPriorities, taskStatuses } from '@/features/tasks/model';
import { forbidden } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import pending from '@/assets/dashboard/pending.svg';
import trend from '@/assets/dashboard/trend.svg';
import completedIcon from '@/assets/dashboard/completed.svg';
import projectViolet from '@/assets/dashboard/project-violet.svg';
import projectTeal from '@/assets/dashboard/project-teal.svg';
import { FileIcon } from '@/features/files/FileIcon';
import download from '@/assets/dashboard/download.svg';
import calendar from '@/assets/dashboard/calendar.svg';
import assistant from '@/assets/dashboard/assistant-thumbnail.png';
import send from '@/assets/dashboard/send.svg';
import assistantWashStart from '@/assets/dashboard/assistant-wash-start.svg';
import assistantWashEnd from '@/assets/dashboard/assistant-wash-end.svg';
import inProgressIcon from '@/assets/dashboard/in-progress.svg';
import { Avatar, Badge, Button, Card, Modal, StateMessage } from '@/shared/ui';
import type { ChartSeries, DashboardState, Summary } from './model';
import styles from './dashboard.module.css';

const labels = ['pendingTasks', 'In Progress', 'Completed'] as const;
const metrics = ['pending', 'inProgress', 'completed'] as const;
const icons = [pending, inProgressIcon, completedIcon];
const priority = {
  Critical: 'danger',
  High: 'danger',
  Medium: 'warning',
  Low: 'success',
} as const;

function Progress({
  label,
  value,
  max = 100,
}: {
  label: string;
  value: number;
  max?: number;
}) {
  return (
    <progress
      className={styles.progress}
      aria-label={label}
      value={max > 0 ? value : 0}
      max={max > 0 ? max : 1}
    />
  );
}

function Change({ value }: { value: number }) {
  const { t, locale } = useLocale();
  return (
    <span className={styles.change}>
      <img src={trend} alt="" />
      {value > 0 ? '+' : ''}
      {new Intl.NumberFormat(locale, { style: 'percent' }).format(
        value / 100,
      )}{' '}
      {t('lastMonth')}
    </span>
  );
}

function Metric({ index, summary }: { index: number; summary?: Summary }) {
  const { t } = useLocale();
  return (
    <Card className={styles.metric} data-tone={metrics[index]}>
      <div className={styles.heading}>
        <h2>{t(labels[index])}</h2>
        <span className={styles.metricIcon}>
          <img src={icons[index]} alt="" />
        </span>
      </div>
      {summary ? (
        <>
          <div className={styles.metricValue}>
            <strong>{summary.count}</strong>
            <Change value={summary.change} />
          </div>
          <div className={styles.ratio}>
            {summary.count}/{summary.total}
          </div>
          <Progress
            label={t(labels[index])}
            value={summary.count}
            max={summary.total}
          />
        </>
      ) : (
        <p className={styles.muted}>{t('fieldsPending')}</p>
      )}
    </Card>
  );
}

function Panel({
  title,
  to,
  toolbar,
  className,
  scrollable = false,
  children,
}: {
  title: string;
  to?: string;
  toolbar?: ReactNode;
  className?: string;
  scrollable?: boolean;
  children: ReactNode;
}) {
  const { t } = useLocale();
  const id = useId();
  return (
    <section aria-labelledby={id} className={className}>
      <Card className={styles.panel}>
        <div className={styles.heading}>
          <h2 id={id}>{title}</h2>
          {toolbar}
          {to && (
            <Link to={to} aria-label={t('viewAll') + ' ' + title}>
              {t('viewAll')}
            </Link>
          )}
        </div>
        {scrollable ? (
          <div
            className={styles.panelBody}
            role="group"
            aria-labelledby={id}
            tabIndex={0}
          >
            {children}
          </div>
        ) : (
          children
        )}
      </Card>
    </section>
  );
}

function Filter({
  label,
  value,
  options,
  change,
}: {
  label: string;
  value: string;
  options: readonly string[];
  change: (value: string) => void;
}) {
  return (
    <Select
      variant="compact"
      label={label}
      value={value}
      disabled={!options.length}
      onChange={(event) => change(event.currentTarget.value)}
    >
      {!options.length && <option value="">{label}</option>}
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </Select>
  );
}

function ProjectChart({
  data,
  live = false,
}: {
  data: readonly ChartSeries[];
  live?: boolean;
}) {
  const { t, locale } = useLocale();
  const [project, setProject] = useState('');
  const [period, setPeriod] = useState('');
  const projects = [...new Set(data.map((item) => item.project))];
  const activeProject = projects.includes(project)
    ? project
    : (projects[0] ?? '');
  const periods = [
    ...new Set(
      data
        .filter((item) => item.project === activeProject)
        .map((item) => item.period),
    ),
  ];
  const activePeriod = periods.includes(period) ? period : (periods[0] ?? '');
  const series = data.find(
    (item) => item.project === activeProject && item.period === activePeriod,
  );
  const points = series?.points ?? [];
  const max = Math.max(1, ...points.map((p) => p.value));
  const magnitude = 10 ** Math.floor(Math.log10(max / 4));
  const tick = Math.max(
    1,
    Math.ceil(Math.ceil(max / (4 * magnitude)) * magnitude),
  );
  const positions = points.map((point, index) => [
    (index + 0.5) * (100 / points.length),
    33 - (point.value / (tick * 5)) * 32,
  ]);
  const path = positions
    .map(([x, y], index) => {
      if (points[index].future) return '';
      if (!index || points[index - 1].future) return 'M ' + x + ' ' + y;
      const [previousX, previousY] = positions[index - 1];
      const middle = (previousX + x) / 2;
      return `C ${middle} ${previousY}, ${middle} ${y}, ${x} ${y}`;
    })
    .join(' ');
  const tickFormat = new Intl.NumberFormat(locale);
  const gradient = useId();
  return (
    <Panel
      title={t('overview')}
      className={styles.overview}
      toolbar={
        <div className={styles.filters}>
          <Filter
            label={t(live ? 'chartMetric' : 'projectFilter')}
            options={projects}
            value={activeProject}
            change={setProject}
          />
          {!live && (
            <Filter
              label={t('periodFilter')}
              options={periods}
              value={activePeriod}
              change={setPeriod}
            />
          )}
        </div>
      }
    >
      {points.length ? (
        <figure className={styles.chart}>
          <div className={styles.chartAxis} aria-hidden="true">
            {[5, 4, 3, 2, 1, 0].map((level) => (
              <span key={level}>{tickFormat.format(level * tick)}</span>
            ))}
          </div>
          <svg
            viewBox="0 0 100 34"
            role="img"
            aria-label={
              activeProject +
              ', ' +
              activePeriod +
              ': ' +
              points
                .map(
                  (p) =>
                    p.label +
                    ' ' +
                    p.value +
                    (p.future ? ' (' + t('futurePeriod') + ')' : ''),
                )
                .join(', ')
            }
          >
            <defs>
              <linearGradient
                id={gradient}
                x2="0"
                y2="1"
                gradientUnits="objectBoundingBox"
              >
                <stop stopColor="var(--color-primary-100)" stopOpacity="0.45" />
                <stop
                  offset="1"
                  stopColor="var(--color-white)"
                  stopOpacity="0"
                />
              </linearGradient>
            </defs>
            {!live && (
              <path
                d={
                  path +
                  ' L ' +
                  positions.at(-1)?.[0] +
                  ' 34 L ' +
                  positions[0][0] +
                  ' 34 Z'
                }
                fill={'url(#' + gradient + ')'}
              />
            )}
            <path
              d={path}
              fill="none"
              stroke="var(--color-primary-400)"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
            {live &&
              positions.map(([x, y], index) => (
                <path
                  key={index}
                  d={`M ${x} ${y} h 0`}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  className={
                    points[index].future
                      ? styles.futurePoint
                      : styles.actualPoint
                  }
                />
              ))}
          </svg>
          <figcaption>
            {points.map((p, index) => (
              <span
                key={index}
                className={p.future ? styles.future : undefined}
                title={p.future ? t('futurePeriod') : p.label}
              >
                {p.label}
              </span>
            ))}
          </figcaption>
        </figure>
      ) : (
        <p className={styles.empty}>{t('timelineEmpty')}</p>
      )}
    </Panel>
  );
}

const feedback = {
  loading: 'dashboardLoading',
  empty: 'dashboardEmpty',
  unmapped: 'dashboardContract',
  error: 'dashboardError',
  forbidden: 'dashboardDenied',
} as const;

export function DashboardView({
  state,
  retry,
}: {
  state: DashboardState;
  retry?: () => void;
}) {
  const { t, locale } = useLocale();
  const format = new Intl.NumberFormat(locale);
  const live = state.kind === 'live' ? state.data : undefined;
  const data = state.kind === 'ready' ? state.data : undefined;
  const [team, setTeam] = useState('');
  const [action, setAction] = useState<'download'>();
  const selectedTeam =
    data?.teams.find((item) => item.name === team) ?? data?.teams[0];
  const completion = data?.completionRate;
  if (live) return <LiveOverview data={live} />;
  return (
    <div aria-busy={state.kind === 'loading'}>
      <h1 className="sr-only">{t('Dashboard')}</h1>
      {state.kind !== 'ready' && state.kind !== 'live' && (
        <Card className={styles.feedback}>
          {state.kind === 'loading' ? (
            <StateMessage kind="loading" title={t(feedback.loading)} />
          ) : (
            <StateMessage
              kind={
                state.kind === 'error' || state.kind === 'forbidden'
                  ? 'error'
                  : 'empty'
              }
              title={t(feedback[state.kind])}
              action={
                retry &&
                state.kind !== 'forbidden' && (
                  <Button variant="outline" onClick={retry}>
                    {t('retryDashboard')}
                  </Button>
                )
              }
            />
          )}
        </Card>
      )}
      {state.kind === 'ready' && (
        <div className={styles.grid}>
          {metrics.map((key, index) => (
            <Metric key={key} index={index} summary={data?.[key]} />
          ))}
          <Card className={styles.metric}>
            <div className={styles.completion}>
              <div>
                <h2>{t('completionRate')}</h2>
                {completion ? (
                  <>
                    <strong>{completion.percent}%</strong>
                    <Change value={completion.change} />
                  </>
                ) : (
                  <p className={styles.muted}>{t('fieldsPending')}</p>
                )}
              </div>
              {completion && (
                <svg
                  className={styles.gauge}
                  viewBox="0 0 96 58"
                  aria-hidden="true"
                >
                  <path
                    d="M3 52a45 45 0 0 1 90 0"
                    pathLength="100"
                    stroke="var(--color-secondary-50)"
                  />
                  <path
                    d="M3 52a45 45 0 0 1 90 0"
                    pathLength="100"
                    stroke="var(--color-secondary-500)"
                    strokeDasharray={
                      Math.max(0, Math.min(100, completion.percent)) + ' 100'
                    }
                  />
                  <path
                    d="M48 52V24"
                    stroke="var(--color-secondary-500)"
                    transform={
                      'rotate(' + (completion.percent * 1.8 - 90) + ' 48 52)'
                    }
                  />
                  <circle
                    cx="48"
                    cy="52"
                    r="3"
                    fill="var(--color-white)"
                    stroke="var(--color-secondary-500)"
                  />
                </svg>
              )}
            </div>
          </Card>
          <ProjectChart data={data?.series ?? []} />
          <Panel
            title={t('activeProjects')}
            to="/projects"
            className={styles.middle}
            scrollable
          >
            {data?.projects.length ? (
              <ul className={styles.list}>
                {data.projects.map((item, i) => (
                  <li
                    key={item.name}
                    className={styles.listCard}
                    data-project-tone={i % 2 ? 'teal' : 'violet'}
                  >
                    <div className={styles.row}>
                      <span className={styles.projectIcon}>
                        <img src={i % 2 ? projectTeal : projectViolet} alt="" />
                      </span>
                      {item.name}
                    </div>
                    <Progress
                      label={item.name + ' ' + t('progressLabel')}
                      value={item.completed}
                      max={item.total}
                    />
                    <small>
                      Task: {item.completed}/{item.total}
                    </small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.empty}>{t('noEntries')}</p>
            )}
          </Panel>
          <Panel
            title={t('recentFiles')}
            to="/files"
            className={styles.middle}
            scrollable
          >
            {data?.files.length ? (
              <ul className={styles.files}>
                {data.files.map((item) => (
                  <li key={item.name}>
                    <FileIcon file={item} compact />
                    <div>
                      <span>{item.name}</span>
                      <small>{item.byline}</small>
                    </div>
                    <button
                      type="button"
                      aria-label={t('downloadFile') + ' ' + item.name}
                      onClick={() => setAction('download')}
                    >
                      <img src={download} alt="" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.empty}>{t('noEntries')}</p>
            )}
          </Panel>
          <Panel
            title={t('Tasks')}
            to="/tasks"
            className={styles.bottom}
            scrollable
          >
            {data?.tasks.length ? (
              <ul className={styles.list}>
                {data.tasks.map((item) => (
                  <li key={item.name} className={styles.listCard}>
                    <div className={styles.row}>
                      {item.name}
                      <Badge tone={priority[item.priority]}>
                        {item.priority}
                      </Badge>
                    </div>
                    <div className={styles.row}>
                      <small>{item.due}</small>
                      <small>{item.percent}%</small>
                    </div>
                    <Progress
                      label={item.name + ' ' + t('progressLabel')}
                      value={item.percent}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.empty}>{t('noEntries')}</p>
            )}
          </Panel>
          <Panel
            title={t('projectTeams')}
            className={styles.bottom}
            scrollable
            toolbar={
              <Filter
                label={t('teamFilter')}
                value={selectedTeam?.name ?? ''}
                options={data?.teams.map((item) => item.name) ?? []}
                change={setTeam}
              />
            }
          >
            {selectedTeam?.members.length ? (
              <>
                <div className={styles.row}>
                  <small>{t('name')}</small>
                  <small>{t('Tasks')}</small>
                </div>
                <ul className={styles.members}>
                  {selectedTeam.members.map((item) => (
                    <li key={item.name}>
                      <Avatar
                        name={item.name}
                        src={item.avatarSrc}
                        size="small"
                        decorative
                      />
                      <div>
                        {item.name}{' '}
                        {item.leader && <small>{t('leader')}</small>}
                        <Progress
                          label={item.name + ' ' + t('progressLabel')}
                          value={item.completed}
                          max={item.total}
                        />
                      </div>
                      <small>
                        {item.completed}/{item.total}
                      </small>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className={styles.empty}>{t('noEntries')}</p>
            )}
          </Panel>
          <Panel
            title={t('upcoming')}
            to="/meetings"
            className={styles.bottom}
            scrollable
          >
            {data?.meetings.length ? (
              <ul className={styles.list}>
                {data.meetings.map((item) => (
                  <li key={item.name} className={styles.listCard}>
                    <div className={styles.row}>
                      {item.name}
                      <small className={styles.date}>
                        {item.date}
                        <img src={calendar} alt="" />
                      </small>
                    </div>
                    <div className={styles.row}>
                      <span className={styles.attendees}>
                        {item.attendees.map((person) => (
                          <Avatar
                            key={person.name}
                            name={person.name}
                            src={person.avatarSrc}
                          />
                        ))}
                        {!!item.more && (
                          <span
                            className={styles.attendeeMore}
                            aria-label={
                              format.format(item.more) +
                              ' ' +
                              t('moreAttendees')
                            }
                          >
                            +{item.more}
                          </span>
                        )}
                      </span>
                      <small>{item.time}</small>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.empty}>{t('noEntries')}</p>
            )}
          </Panel>
          <Panel title={t('askAI')} className={styles.assistant}>
            <img className={styles.washStart} src={assistantWashStart} alt="" />
            <img className={styles.washEnd} src={assistantWashEnd} alt="" />
            <div className={styles.assistantIntro}>
              <img src={assistant} alt="" />
              <p>{t('askPrompt')}</p>
            </div>
            <Link className={styles.prompt} to="/ask-ai">
              {t('askAI')} <img src={send} alt="" />
            </Link>
          </Panel>
        </div>
      )}
      <Modal
        open={!!action}
        title={t('fileDownload')}
        onClose={() => setAction(undefined)}
      >
        <p>{t('downloadPending')}</p>
      </Modal>
    </div>
  );
}

function LiveOverview({ data }: { data: import('./api').LiveDashboard }) {
  const { t, locale } = useLocale();
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: 'percent' });
  const projects = decodeDashboardRows(
    dashboardRows.active_projects,
    data.active_projects,
  );
  const teams = decodeDashboardRows(dashboardRows.teams, data.teams);
  const files = decodeDashboardRows(
    dashboardRows.recent_files,
    data.recent_files,
  );
  const tasks = decodeDashboardRows(dashboardRows.tasks, data.tasks);
  const activity = decodeDashboardRows(
    dashboardRows.recent_activity,
    data.recent_activity,
  );
  const taskDate = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
  const activityDate = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const timeline = data.project_overview ?? {};
  const points = timelinePoints.safeParse(timeline.data);
  const period =
    typeof timeline.period === 'string'
      ? timeline.period +
        (typeof timeline.year === 'number'
          ? ' · ' + number.format(timeline.year)
          : '')
      : '';
  const metrics = [
    ['allProjects', 'projects'],
    ['createdTasks', 'created_tasks'],
    ['completedTasks', 'completed_tasks'],
  ] as const;
  const series = points.success
    ? metrics.map(([label, key]) => ({
        project: t(label),
        period,
        points: [...points.data]
          .sort((a, b) => a.year - b.year || a.month_number - b.month_number)
          .map((point) => ({
            label:
              locale === 'en'
                ? point.label
                : new Intl.DateTimeFormat(locale, {
                    month: 'short',
                    timeZone: 'UTC',
                  }).format(
                    new Date(Date.UTC(point.year, point.month_number - 1, 1)),
                  ),
            value: point[key],
            future: point.is_future,
          })),
      }))
    : [];
  const emptyTimeline =
    timeline.data == null ||
    (Array.isArray(timeline.data) && timeline.data.length === 0) ||
    (typeof timeline.data === 'object' &&
      !Array.isArray(timeline.data) &&
      Object.keys(timeline.data).length === 0);
  return (
    <>
      <h1 className="sr-only">{t('Dashboard')}</h1>
      <div className={styles.grid}>
        {Object.keys(data.overview).length > 0 && (
          <div className={styles.metrics}>
            {(['projects', 'tasks', 'meetings', 'teams'] as const)
              .map((label) => [label, data.overview[label]] as const)
              .filter(([, value]) => value !== undefined)
              .map(([label, value]) => (
                <Card key={label} className={styles.metric}>
                  <h2>
                    {t(
                      (
                        {
                          projects: 'Projects',
                          tasks: 'Tasks',
                          meetings: 'Meetings',
                          teams: 'projectTeams',
                        } as const
                      )[label],
                    )}
                  </h2>
                  <strong>{value == null ? '—' : number.format(value)}</strong>
                </Card>
              ))}
          </div>
        )}
        {points.success && points.data.length ? (
          <ProjectChart data={series} live />
        ) : (
          <Panel title={t('overview')} className={styles.overview}>
            {typeof timeline.period === 'string' && (
              <p className={styles.muted}>
                {timeline.period}
                {typeof timeline.year === 'number'
                  ? ' · ' + number.format(timeline.year)
                  : ''}
              </p>
            )}
            <p className={styles.empty}>
              {emptyTimeline ? t('timelineEmpty') : t('timelineUnknown')}
            </p>
          </Panel>
        )}
        <Panel
          title={t('activeProjects')}
          to="/projects"
          className={styles.middle}
          scrollable
        >
          <ul className={styles.list}>
            {projects.rows.map((item, i) => (
              <li
                key={item.id}
                className={styles.listCard}
                data-project-tone={i % 2 ? 'teal' : 'violet'}
              >
                <div className={styles.row}>
                  <span className={styles.projectIcon}>
                    <img src={i % 2 ? projectTeal : projectViolet} alt="" />
                  </span>
                  <Link className={styles.liveLink} to={'/projects/' + item.id}>
                    <bdi>{item.name}</bdi>
                  </Link>
                </div>
                <Progress
                  label={item.name + ' ' + t('progressLabel')}
                  value={item.progress}
                />
                <small>
                  {percent.format(item.progress / 100)}
                  {item.tasks_completed !== null &&
                    item.tasks_total !== null && (
                      <>
                        {' '}
                        · {t('Tasks')}{' '}
                        <bdi dir="ltr">
                          {number.format(item.tasks_completed)}/
                          {number.format(item.tasks_total)}
                        </bdi>
                      </>
                    )}
                </small>
              </li>
            ))}
          </ul>
          <LiveSectionState
            rows={projects.rows.length}
            incomplete={projects.incomplete}
            available={data.active_projects !== undefined}
          />
        </Panel>
        <Panel
          title={t('recentFiles')}
          to="/files"
          className={styles.middle}
          scrollable
        >
          <ul className={styles.files}>
            {files.rows.map((file) => (
              <LiveFile key={file.id} file={file} />
            ))}
          </ul>
          <LiveSectionState
            rows={files.rows.length}
            incomplete={files.incomplete}
            available={data.recent_files !== undefined}
          />
        </Panel>
        <Panel
          title={t('Tasks')}
          to="/tasks"
          className={styles.bottom}
          scrollable
        >
          <ul className={styles.list}>
            {tasks.rows.map((task) => {
              const level = taskPriorities.find(
                (value) => value.toLowerCase() === task.priority.toLowerCase(),
              );
              const status = taskStatuses.find(
                (value) =>
                  value.toLowerCase() ===
                  task.status.toLowerCase().replaceAll('_', ' '),
              );
              return (
                <li key={task.id} className={styles.listCard}>
                  <div className={styles.taskHeading}>
                    <bdi>{task.name}</bdi>
                    {level ? (
                      <Badge tone={priority[level]}>{t(level)}</Badge>
                    ) : (
                      <bdi>{task.priority}</bdi>
                    )}
                  </div>
                  <small>
                    {status ? t(status) : <bdi>{task.status_label}</bdi>}
                  </small>
                  <small>
                    <bdi>{task.project.name}</bdi>
                    {task.assignee && (
                      <>
                        {' '}
                        · <bdi>{task.assignee.name}</bdi>
                      </>
                    )}
                  </small>
                  {task.due_date && (
                    <small>
                      {t('taskDueDate')}{' '}
                      <time dateTime={task.due_date}>
                        {taskDate.format(new Date(task.due_date))}
                      </time>
                    </small>
                  )}
                </li>
              );
            })}
          </ul>
          <LiveSectionState
            rows={tasks.rows.length}
            incomplete={tasks.incomplete}
            available={data.tasks !== undefined}
          />
        </Panel>
        <Panel
          title={t('projectTeams')}
          to="/teams"
          className={styles.bottom}
          scrollable
        >
          <ul className={styles.list}>
            {teams.rows.map((team) => (
              <li key={team.id} className={styles.listCard}>
                <Link
                  className={styles.liveLink}
                  to={'/teams?search=' + encodeURIComponent(team.name)}
                >
                  <bdi>{team.name}</bdi>
                </Link>
                {team.description && (
                  <small dir="auto">{team.description}</small>
                )}
                <small>
                  {t('meetingParticipants')} {number.format(team.members_count)}{' '}
                  · {t('Projects')} {number.format(team.projects_count)}
                </small>
              </li>
            ))}
          </ul>
          <LiveSectionState
            rows={teams.rows.length}
            incomplete={teams.incomplete}
            available={data.teams !== undefined}
          />
        </Panel>
        <Panel
          title={t('upcoming')}
          to="/meetings"
          className={styles.bottom}
          scrollable
        >
          <p className={styles.empty}>
            {data.upcoming_meetings === undefined
              ? t('fieldsPending')
              : data.upcoming_meetings?.items?.length
                ? t('partialItems')
                : t('noEntries')}
          </p>
        </Panel>
        <Panel title={t('askAI')} className={styles.assistant}>
          <img className={styles.washStart} src={assistantWashStart} alt="" />
          <img className={styles.washEnd} src={assistantWashEnd} alt="" />
          <div className={styles.assistantIntro}>
            <img src={assistant} alt="" />
            <p>{t('askPrompt')}</p>
          </div>
          <Link className={styles.prompt} to="/ask-ai">
            {t('askAI')} <img src={send} alt="" />
          </Link>
        </Panel>
        {data.recent_activity !== undefined && (
          <Panel
            title={t('recentActivity')}
            className={styles.liveActivity}
            scrollable
          >
            <ul className={styles.list}>
              {activity.rows.map((entry) => (
                <li key={entry.id} className={styles.listCard}>
                  <div className={styles.activityActor}>
                    <Avatar
                      decorative
                      size="small"
                      name={entry.user.name}
                      src={avatarSource(entry.user.avatar_url)}
                    />
                    <bdi>{entry.user.name}</bdi>
                  </div>
                  <span dir="auto">{entry.description}</span>
                  <small>
                    <time dateTime={entry.created_at}>
                      {activityDate.format(new Date(entry.created_at))}
                    </time>
                  </small>
                </li>
              ))}
            </ul>
            <LiveSectionState
              rows={activity.rows.length}
              incomplete={activity.incomplete}
              available
            />
          </Panel>
        )}
      </div>
    </>
  );
}

function LiveSectionState({
  rows,
  incomplete,
  available,
}: {
  rows: number;
  incomplete: boolean;
  available: boolean;
}) {
  const { t } = useLocale();
  if (rows && !incomplete) return null;
  return (
    <p className={styles.empty}>
      {t(
        incomplete ? 'partialItems' : available ? 'noEntries' : 'fieldsPending',
      )}
    </p>
  );
}

type DashboardFile = ReturnType<
  typeof decodeDashboardRows<typeof dashboardRows.recent_files>
>['rows'][number];
function LiveFile({ file }: { file: DashboardFile }) {
  const { t, locale } = useLocale();
  const [status, setStatus] = useState<
    'pending' | 'accessDenied' | 'loadFailed'
  >();
  return (
    <li>
      <FileIcon file={file} compact />
      <div>
        <Link className={styles.liveLink} to={'/files#file-' + file.id}>
          <bdi>{file.name}</bdi>
        </Link>
        <small>
          <bdi>{file.uploaded_by.name}</bdi> ·{' '}
          <bdi>{file.file_size_formatted}</bdi>
        </small>
        <small>
          <bdi>{file.project.name}</bdi> ·{' '}
          <time dateTime={file.created_at}>
            {new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
              new Date(file.created_at),
            )}
          </time>
        </small>
        {status && status !== 'pending' && (
          <small role="alert">{t(status)}</small>
        )}
      </div>
      <button
        type="button"
        disabled={status === 'pending'}
        aria-label={t('downloadFile') + ' ' + file.name}
        onClick={async () => {
          setStatus('pending');
          try {
            await downloadFile(file.id, file.name);
            setStatus(undefined);
          } catch (error) {
            setStatus(forbidden(error) ? 'accessDenied' : 'loadFailed');
          }
        }}
      >
        <img src={download} alt="" />
      </button>
    </li>
  );
}
