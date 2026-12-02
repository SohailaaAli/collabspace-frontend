import { Link, NavLink, useParams } from 'react-router';
import { forbidden, resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Badge, Card, Input, Select, StateMessage } from '@/shared/ui';
import { Access } from '@/features/authorization/Access';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import {
  priorities,
  statuses,
  updateProject,
  useProject,
  useProjectSummary,
} from './api';
import { ProjectTeams } from '@/features/teams/ProjectTeams';
import { ProjectFiles } from '@/features/files/ProjectFiles';
import { Tasks } from '@/features/tasks/Tasks';
import { useProjectTeams } from '@/features/teams/api';
import { Avatar } from '@/shared/ui';
import { avatarSource } from '@/features/auth/profile';
import { ProjectOverviewChart } from './ProjectOverviewChart';
import styles from './projects.module.css';

export const tabs = [
  'overview',
  'projectTasks',
  'projectTeams',
  'projectFiles',
] as const;
const paths = ['', '/tasks', '/teams', '/files'];
const taskStatuses = [
  ['pendingTasks', 'pending', 'pending_percentage'],
  ['In Progress', 'in_progress', 'in_progress_percentage'],
  ['In Review', 'in_review', 'in_review_percentage'],
  ['Completed', 'completed', 'completed_percentage'],
] as const;
const workspaceCounts = [
  ['projectFiles', 'files'],
  ['Meetings', 'meetings'],
  ['projectMessages', 'messages'],
  ['projectTeams', 'teams'],
  ['projectDirectMembers', 'direct_members'],
] as const;

export function ProjectDetail({
  tab = 'overview',
}: {
  tab?: (typeof tabs)[number];
}) {
  const { t, locale } = useLocale();
  const id = resourceId.safeParse(useParams().projectId);
  const directory = useProjectSummary(id.data);
  const project = useProject(
    id.success ? id.data : 0,
    id.success && tab === 'overview',
  );
  if (!id.success)
    return <StateMessage kind="error" title={t('invalidProject')} />;
  const denied = forbidden(project.error);
  const overview =
    project.isSuccess && typeof project.data === 'object'
      ? project.data
      : undefined;
  const listRow = denied || directory.isError ? undefined : directory.data;
  const summary = denied ? undefined : (overview ?? listRow);
  const due = overview?.due_date_indicator;
  const stats = overview?.tasks_statistics;
  const counts = overview?.counts;
  const overviewFeedback = {
    ...project,
    data: typeof project.data === 'string' ? project.data : undefined,
  };
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 2,
  });
  const dates = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
  const status = statuses.find((item) => item === summary?.status);
  const priority = priorities.find((item) => item === summary?.priority);

  function formatDate(value: string | null | undefined) {
    return value ? (
      <time dateTime={value}>{dates.format(new Date(value))}</time>
    ) : (
      t('unspecified')
    );
  }
  const path = '/projects/' + id.data;
  return (
    <section className={styles.stack}>
      <header className={styles.heading}>
        <div className={styles.projectTitle}>
          <nav aria-label={t('allProjects')}>
            <Link to="/projects">{t('Projects')}</Link>

            {summary && (
              <>
                {' '}
                <span aria-hidden="true" className={styles.breadcrumbArrow}>
                  &rsaquo;
                </span>{' '}
                <bdi>{summary.name}</bdi>
              </>
            )}
          </nav>
          <div className={styles.identity}>
            <h1>
              <bdi>{summary?.name ?? t('projectDetails')}</bdi>
            </h1>

            {summary && (
              <Badge tone="success">
                {percent.format(summary.progress_percentage / 100)}
              </Badge>
            )}
          </div>
        </div>

        {summary && (
          <Card className={styles.schedule}>
            <div className={styles.scheduleTitle}>
              <strong>{t('deadline')}</strong>
              {due?.is_overdue && (
                <Badge tone="danger">{t('projectOverdue')}</Badge>
              )}
            </div>
            <progress
              aria-label={t('progress')}
              max={100}
              value={summary.progress_percentage}
            />
            <div>
              {t('startDate')}{' '}
              {formatDate(due?.start_date ?? listRow?.start_date)} ·{' '}
              {t('deadline')} {formatDate(due?.deadline ?? listRow?.deadline)}
            </div>
            {due && (
              <div>
                {t('projectDaysRemaining')}{' '}
                <bdi>{number.format(due.days_remaining)}</bdi> ·{' '}
                {t('projectTotalDays')}{' '}
                <bdi>{number.format(due.total_days)}</bdi>
              </div>
            )}
          </Card>
        )}
      </header>
      {tab === 'overview' && summary && (
        <Access permission="createProject">
          <div className={styles.editAction}>
            <ResourceMutation
              title={t('editProject')}
              validationMessage={t('checkDetails')}
              invalidate={[['projects'], ['dashboard']]}
              action={(fields) =>
                updateProject(summary.id, Object.fromEntries(fields))
              }
              fields={
                <>
                  <Input
                    name="name"
                    label={t('projectName')}
                    defaultValue={summary.name}
                    required
                    maxLength={255}
                  />
                  <Select
                    name="priority"
                    label={t('priority')}
                    defaultValue={priority ?? ''}
                    required
                  >
                    <option value="">{t('selectPriority')}</option>
                    {priorities.map((value) => (
                      <option key={value} value={value}>
                        {t(value)}
                      </option>
                    ))}
                  </Select>
                  <Select
                    name="status"
                    label={t('status')}
                    defaultValue={status ?? ''}
                    required
                  >
                    <option value="">{t('selectStatus')}</option>
                    {statuses.map((value) => (
                      <option key={value} value={value}>
                        {t(value)}
                      </option>
                    ))}
                  </Select>
                </>
              }
            />
          </div>
        </Access>
      )}
      <nav className={styles.tabs} aria-label={t('overview')}>
        {tabs.map((key, i) => (
          <NavLink key={key} to={path + paths[i]} end>
            {t(key)}
          </NavLink>
        ))}
      </nav>
      {tab === 'overview' &&
        (summary ? (
          <div className={styles.overview}>
            <Card>
              <h2>{t('description')}</h2>
              <p dir="auto">
                {summary.description || t('projectNoDescription')}
              </p>
            </Card>
            <Card className={styles.projectChart}>
              {overview?.chart ? (
                <ProjectOverviewChart chart={overview.chart} />
              ) : (
                <>
                  <h2>{t('overview')}</h2>
                  <ResourceFeedback
                    query={overviewFeedback}
                    unavailable="projectDetailsUnavailable"
                  />
                </>
              )}
            </Card>
            <Card className={styles.projectFacts}>
              <h2>{t('projectDetails')}</h2>
              <dl className={styles.facts}>
                <div>
                  <dt>{t('status')}</dt>
                  <dd>
                    {status ? t(status) : summary.status || t('unspecified')}
                  </dd>
                </div>
                <div>
                  <dt>{t('priority')}</dt>
                  <dd>
                    {priority
                      ? t(priority)
                      : summary.priority || t('unspecified')}
                  </dd>
                </div>
                {overview?.created_at && (
                  <div>
                    <dt>{t('projectCreatedAt')}</dt>
                    <dd>{formatDate(overview.created_at)}</dd>
                  </div>
                )}
                {overview?.updated_at && (
                  <div>
                    <dt>{t('projectUpdatedAt')}</dt>
                    <dd>{formatDate(overview.updated_at)}</dd>
                  </div>
                )}
                {counts
                  ? workspaceCounts.map(([label, key]) => (
                      <div key={key}>
                        <dt>{t(label)}</dt>
                        <dd>{number.format(counts[key])}</dd>
                      </div>
                    ))
                  : listRow && (
                      <>
                        <div>
                          <dt>{t('projectFiles')}</dt>
                          <dd>{number.format(listRow.files_count)}</dd>
                        </div>
                        <div>
                          <dt>{t('projectTeams')}</dt>
                          <dd>{number.format(listRow.teams.length)}</dd>
                        </div>
                      </>
                    )}
              </dl>
            </Card>
            <Card className={styles.projectProgress}>
              <h2>{t('progress')}</h2>
              <svg
                className={styles.gauge}
                viewBox="0 0 128 72"
                aria-hidden="true"
              >
                <path d="M 8 64 A 56 56 0 0 1 120 64" pathLength="100" />
                <path
                  d="M 8 64 A 56 56 0 0 1 120 64"
                  pathLength="100"
                  strokeDasharray={summary.progress_percentage + ' 100'}
                />
                <line
                  x1="64"
                  x2="64"
                  y1="64"
                  y2="31"
                  transform={`rotate(${summary.progress_percentage * 1.8 - 90} 64 64)`}
                />
                <circle cx="64" cy="64" r="4" />
              </svg>
              <p className={styles.progressValue}>
                {percent.format(summary.progress_percentage / 100)}
              </p>
              <progress
                aria-label={t('progress')}
                max={100}
                value={summary.progress_percentage}
              />
              {stats && (
                <dl className={styles.taskBreakdown}>
                  <div>
                    <dt>{t('Tasks')}</dt>
                    <dd>{number.format(stats.total)}</dd>
                  </div>
                  <div>
                    <dt>{t('completionRate')}</dt>
                    <dd>{percent.format(stats.completion_rate / 100)}</dd>
                  </div>
                  {taskStatuses.map(([label, key, percentage]) => (
                    <div key={key}>
                      <dt>{t(label)}</dt>
                      <dd>
                        <bdi dir="ltr">
                          {number.format(stats[key])}/
                          {number.format(stats.total)}
                        </bdi>{' '}
                        · {percent.format(stats[percentage] / 100)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </Card>
            {overview && (
              <OverviewMembers projectId={id.data} teamPath={path + '/teams'} />
            )}
          </div>
        ) : (
          <Card>
            <ResourceFeedback
              query={
                project.isError || (!directory.isPending && !directory.isError)
                  ? overviewFeedback
                  : { ...directory, data: undefined }
              }
              unavailable="projectDetailsUnavailable"
            />
          </Card>
        ))}
      {tab === 'projectTasks' && <Tasks key={id.data} projectId={id.data} />}
      {tab === 'projectTeams' && <ProjectTeams id={id.data} />}
      {tab === 'projectFiles' && <ProjectFiles key={id.data} id={id.data} />}
    </section>
  );
}

function OverviewMembers({
  projectId,
  teamPath,
}: {
  projectId: number;
  teamPath: string;
}) {
  const { t } = useLocale();
  const query = useProjectTeams(projectId);
  const members = query.isSuccess
    ? [
        ...new Map(
          query.data.rows.flatMap((team) =>
            team.members.map((member) => [member.id, member] as const),
          ),
        ).values(),
      ]
    : [];
  return (
    <Card className={styles.overviewMembers}>
      <h2>{t('projectTeams')}</h2>
      {members.length ? (
        <ul>
          {members.map((member) => (
            <li key={member.id}>
              <Avatar
                size="small"
                name={member.name}
                src={avatarSource(member.avatar_url ?? null)}
              />
              <bdi>{member.name}</bdi>
            </li>
          ))}
        </ul>
      ) : (
        <ResourceFeedback
          query={{ ...query, data: query.data?.state }}
          unavailable="projectTeamsUnavailable"
        />
      )}
      <Link to={teamPath}>{t('browseTeams')}</Link>
    </Card>
  );
}
