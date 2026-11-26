import { Link, NavLink, useParams } from 'react-router';
import { forbidden, resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Badge, Card, StateMessage } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { priorities, statuses, useProject, useProjectSummary } from './api';
import { ProjectTeams } from '@/features/teams/ProjectTeams';
import { ProjectFiles } from '@/features/files/ProjectFiles';
import { Tasks } from '@/features/tasks/Tasks';
import styles from './projects.module.css';

export const tabs = [
  'overview',
  'projectTasks',
  'projectTeams',
  'projectFiles',
] as const;
const paths = ['', '/tasks', '/teams', '/files'];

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
  const summary =
    denied || directory.isError
      ? undefined
      : directory.data?.data.find((row) => row.id === id.data);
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
      <nav aria-label={t('allProjects')}>
        <Link to="/projects">{t('allProjects')}</Link>
      </nav>
      <header className={styles.heading}>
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
        {summary && (
          <Card className={styles.schedule}>
            <strong>{t('deadline')}</strong>
            <progress
              aria-label={t('progress')}
              max={100}
              value={summary.progress_percentage}
            />
            <div>
              {t('startDate')} {formatDate(summary.start_date)} ·{' '}
              {t('deadline')} {formatDate(summary.deadline)}
            </div>
          </Card>
        )}
      </header>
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
                <div>
                  <dt>{t('projectFiles')}</dt>
                  <dd>{number.format(summary.files_count)}</dd>
                </div>
                <div>
                  <dt>{t('projectTeams')}</dt>
                  <dd>{number.format(summary.teams.length)}</dd>
                </div>
              </dl>
            </Card>
            <Card>
              <h2>{t('progress')}</h2>
              <p>{percent.format(summary.progress_percentage / 100)}</p>
              <progress
                aria-label={t('progress')}
                max={100}
                value={summary.progress_percentage}
              />
            </Card>
          </div>
        ) : (
          <Card>
            <ResourceFeedback
              query={
                project.isError || (!directory.isPending && !directory.isError)
                  ? project
                  : { ...directory, data: undefined }
              }
              unavailable="projectDetailsUnavailable"
            />
          </Card>
        ))}
      {tab === 'projectTasks' && <Tasks key={id.data} projectId={id.data} />}
      {tab === 'projectTeams' && <ProjectTeams id={id.data} />}
      {tab === 'projectFiles' && <ProjectFiles id={id.data} />}
    </section>
  );
}
