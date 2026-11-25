import { timelinePoints } from './api';
import { useLocale } from '@/shared/locale';
import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import pending from '@/assets/dashboard/pending.svg';
import trend from '@/assets/dashboard/trend.svg';
import completedIcon from '@/assets/dashboard/completed.svg';
import projectViolet from '@/assets/dashboard/project-violet.svg';
import projectTeal from '@/assets/dashboard/project-teal.svg';
import filePdf from '@/assets/dashboard/file-pdf.png';
import fileCode from '@/assets/dashboard/file-code.png';
import fileSql from '@/assets/dashboard/file-sql.png';
import download from '@/assets/dashboard/download.svg';
import calendar from '@/assets/dashboard/calendar.svg';
import assistant from '@/assets/dashboard/assistant.png';
import send from '@/assets/dashboard/send.svg';
import assistantWashStart from '@/assets/dashboard/assistant-wash-start.svg';
import assistantWashEnd from '@/assets/dashboard/assistant-wash-end.svg';
import inProgressIcon from '@/assets/dashboard/in-progress.svg';
import { Avatar, Badge, Button, Card, Modal, StateMessage } from '@/shared/ui';
import type { ChartSeries, DashboardState, Summary } from './model';
import styles from './dashboard.module.css';

const labels = ['Pending Tasks', 'In Progress', 'Completed'] as const;
const metrics = ['pending', 'inProgress', 'completed'] as const;
const icons = [pending, inProgressIcon, completedIcon];
const fileIcons = { pdf: filePdf, code: fileCode, sql: fileSql };
const priority = { High: 'danger', Medium: 'warning', Low: 'success' } as const;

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
  return (
    <span className={styles.change}>
      <img src={trend} alt="" />
      {value > 0 ? '+' : ''}
      {value}% from last month
    </span>
  );
}

function Metric({ index, summary }: { index: number; summary?: Summary }) {
  return (
    <Card className={styles.metric} data-tone={metrics[index]}>
      <div className={styles.heading}>
        <h2>{labels[index]}</h2>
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
            label={labels[index]}
            value={summary.count}
            max={summary.total}
          />
        </>
      ) : (
        <p className={styles.muted}>Unavailable</p>
      )}
    </Card>
  );
}

function Panel({
  title,
  to,
  toolbar,
  className,
  children,
}: {
  title: string;
  to?: string;
  toolbar?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={className}>
      <Card className={styles.panel}>
        <div className={styles.heading}>
          <h2 id={id}>{title}</h2>
          {toolbar}
          {to && (
            <Link to={to} aria-label={'View all ' + title}>
              View All
            </Link>
          )}
        </div>
        {children}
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
    <select
      className={styles.filter}
      aria-label={label}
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
    </select>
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
  const tick = Math.ceil(max / (4 * magnitude)) * magnitude;
  const positions = points.map((point, index) => [
    index * (100 / Math.max(1, points.length - 1)),
    53 - (point.value / (tick * 5)) * 52,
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
  const tickFormat = new Intl.NumberFormat(locale, { notation: 'compact' });
  const gradient = useId();
  return (
    <Panel
      title={live ? t('overview') : 'Project overview'}
      className={styles.overview}
      toolbar={
        <div className={styles.filters}>
          <Filter
            label={live ? t('chartMetric') : 'Project filter'}
            options={projects}
            value={activeProject}
            change={setProject}
          />
          {!live && (
            <Filter
              label="Period filter"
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
            viewBox="0 0 100 54"
            preserveAspectRatio="none"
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
                d={path + ' L ' + positions.at(-1)?.[0] + ' 54 L 0 54 Z'}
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
                <circle
                  key={index}
                  cx={x}
                  cy={y}
                  r={1.2}
                  className={
                    points[index].future
                      ? styles.futurePoint
                      : styles.actualPoint
                  }
                />
              ))}
          </svg>
          <figcaption>
            {points.map((p) => (
              <span
                key={p.label}
                className={p.future ? styles.future : undefined}
                title={p.future ? t('futurePeriod') : undefined}
              >
                {p.label}
              </span>
            ))}
          </figcaption>
        </figure>
      ) : (
        <p className={styles.empty}>No verified project timeline to display.</p>
      )}
    </Panel>
  );
}

const feedback = {
  loading: 'Loading dashboard',
  empty: 'No dashboard data was returned.',
  unmapped: 'Dashboard data is awaiting a verified contract.',
  error: 'The dashboard could not be loaded.',
  forbidden: 'You do not have access to this dashboard.',
};

export function DashboardView({
  state,
  retry,
}: {
  state: DashboardState;
  retry?: () => void;
}) {
  const live = state.kind === 'live' ? state.data : undefined;
  const data = state.kind === 'ready' ? state.data : undefined;
  const [team, setTeam] = useState('');
  const [action, setAction] = useState<'download' | 'ai'>();
  const selectedTeam =
    data?.teams.find((item) => item.name === team) ?? data?.teams[0];
  const completion = data?.completionRate;
  if (live) return <LiveOverview data={live} />;
  return (
    <div aria-busy={state.kind === 'loading'}>
      <h1 className="sr-only">Dashboard</h1>
      {state.kind !== 'ready' && state.kind !== 'live' && (
        <Card className={styles.feedback}>
          {state.kind === 'loading' ? (
            <StateMessage kind="loading" title={feedback.loading} />
          ) : (
            <StateMessage
              kind={
                state.kind === 'error' || state.kind === 'forbidden'
                  ? 'error'
                  : 'empty'
              }
              title={feedback[state.kind]}
              description={
                state.kind === 'unmapped'
                  ? 'The server responded, but the dashboard fields are undocumented.'
                  : undefined
              }
              action={
                retry &&
                state.kind !== 'forbidden' && (
                  <Button variant="outline" onClick={retry}>
                    Retry dashboard
                  </Button>
                )
              }
            />
          )}
        </Card>
      )}
      <div className={styles.grid}>
        {metrics.map((key, index) => (
          <Metric key={key} index={index} summary={data?.[key]} />
        ))}
        <Card className={styles.metric}>
          <div className={styles.completion}>
            <div>
              <h2>Completion Rate</h2>
              {completion ? (
                <>
                  <strong>{completion.percent}%</strong>
                  <Change value={completion.change} />
                </>
              ) : (
                <p className={styles.muted}>Unavailable</p>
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
        <Panel title="Active Projects" to="/projects" className={styles.middle}>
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
                    label={item.name + ' task progress'}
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
            <p className={styles.empty}>No verified projects to display.</p>
          )}
        </Panel>
        <Panel title="Recent Files" to="/files" className={styles.middle}>
          {data?.files.length ? (
            <ul className={styles.files}>
              {data.files.map((item) => (
                <li key={item.name}>
                  <img src={fileIcons[item.kind]} alt="" />
                  <div>
                    <span>{item.name}</span>
                    <small>{item.byline}</small>
                  </div>
                  <button
                    type="button"
                    aria-label={'Download ' + item.name}
                    onClick={() => setAction('download')}
                  >
                    <img src={download} alt="" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.empty}>No verified files to display.</p>
          )}
        </Panel>
        <Panel title="Tasks" to="/tasks" className={styles.bottom}>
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
                    label={item.name + ' task progress'}
                    value={item.percent}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.empty}>No verified tasks to display.</p>
          )}
        </Panel>
        <Panel
          title="Teams"
          className={styles.bottom}
          toolbar={
            <Filter
              label="Team filter"
              value={selectedTeam?.name ?? ''}
              options={data?.teams.map((item) => item.name) ?? []}
              change={setTeam}
            />
          }
        >
          {selectedTeam?.members.length ? (
            <>
              <div className={styles.row}>
                <small>Name</small>
                <small>Tasks</small>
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
                      {item.name} {item.leader && <small>Leader</small>}
                      <Progress
                        label={item.name + ' task progress'}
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
            <p className={styles.empty}>
              No verified team activity to display.
            </p>
          )}
        </Panel>
        <Panel
          title="Upcoming meetings"
          to="/meetings"
          className={styles.bottom}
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
                          aria-label={item.more + ' more attendees'}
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
            <p className={styles.empty}>No verified meetings to display.</p>
          )}
        </Panel>
        <Panel title="Ask AI" className={styles.assistant}>
          <img className={styles.washStart} src={assistantWashStart} alt="" />
          <img className={styles.washEnd} src={assistantWashEnd} alt="" />
          <div className={styles.assistantIntro}>
            <img src={assistant} alt="" />
            <p>Ask me anything about…</p>
          </div>
          <button
            type="button"
            className={styles.prompt}
            onClick={() => setAction('ai')}
          >
            Ask AI availability <img src={send} alt="" />
          </button>
        </Panel>
      </div>
      <Modal
        open={!!action}
        title={action === 'download' ? 'File download' : 'Ask AI'}
        onClose={() => setAction(undefined)}
      >
        <p>
          {action === 'download'
            ? 'Downloads are pending verified file identifiers from the dashboard response.'
            : 'Ask AI is pending confirmation of its request and response contract.'}
        </p>
      </Modal>
    </div>
  );
}

function LiveOverview({ data }: { data: import('./api').LiveDashboard }) {
  const { t } = useLocale();
  const sections = [
    ['Active Projects', data.active_projects.items, '/projects'],
    ['Tasks', data.tasks.items, '/tasks'],
    ['Teams', data.teams.items, '/teams'],
    ['Recent Files', data.recent_files.items, '/files'],
    ['Upcoming meetings', data.upcoming_meetings.items, '/meetings'],
    ['Recent activity', data.recent_activity.items, undefined],
  ] as const;
  const timeline = data.project_overview;
  const points = timelinePoints.safeParse(timeline.data);
  const period =
    typeof timeline.period === 'string'
      ? timeline.period +
        (typeof timeline.year === 'number' ? ' ? ' + timeline.year : '')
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
            label: point.label,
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
      <h1 className="sr-only">Dashboard</h1>
      <div className={styles.grid}>
        {Object.entries(data.overview).map(([label, value]) => (
          <Card key={label} className={styles.metric}>
            <h2>{label[0].toUpperCase() + label.slice(1)}</h2>
            <strong>{new Intl.NumberFormat().format(value)}</strong>
          </Card>
        ))}
        {points.success && points.data.length ? (
          <ProjectChart data={series} live />
        ) : (
          <Panel title={t('overview')} className={styles.overview}>
            {typeof timeline.period === 'string' && (
              <p className={styles.muted}>
                {timeline.period}
                {typeof timeline.year === 'number' ? ' · ' + timeline.year : ''}
              </p>
            )}
            <p className={styles.empty}>
              {emptyTimeline
                ? 'No project activity in this period.'
                : 'Timeline values are awaiting verified point fields.'}
            </p>
          </Panel>
        )}
        {sections.map(([title, items, to]) => (
          <Panel key={title} title={title} to={to} className={styles.middle}>
            <p className={styles.empty}>
              {items.length === 0
                ? 'No entries to display.'
                : items.length +
                  ' returned. Item details are awaiting verified fields.'}
            </p>
          </Panel>
        ))}
        <Panel title="Ask AI" className={styles.middle}>
          <p className={styles.empty}>
            Ask AI is pending confirmation of its request and response contract.
          </p>
        </Panel>
      </div>
    </>
  );
}
