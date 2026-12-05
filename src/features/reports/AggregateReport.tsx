import { isTranslationKey, useLocale } from '@/shared/locale';
import { Card } from '@/shared/ui';
import { MonthlyPlot } from '@/shared/ui/MonthlyPlot';
import type { AggregateReport as Aggregate } from './aggregate';
import styles from './reports.module.css';

export function AggregateReport({ data }: { data: Aggregate }) {
  const { t, locale } = useLocale();
  const number = new Intl.NumberFormat(locale).format;
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 2,
  }).format;
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format;
  const enumLabel = (value: string) =>
    isTranslationKey(value) ? t(value) : value;
  const metrics = (entries: readonly (readonly [string, string])[]) => (
    <dl className={styles.productivity}>
      {entries.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
  if (data.kind === 'teams') {
    const { summary, teams } = data.report;
    return (
      <Card className={styles.chart}>
        <h2>{t('projectTeams')}</h2>
        {metrics([
          [t('projectTeams'), number(summary.total_teams)],
          [t('meetingParticipants'), number(summary.total_members)],
          [t('Tasks'), number(summary.total_assigned_tasks)],
        ])}
        {teams.length ? (
          <ul className={styles.reportRows}>
            {teams.map((team) => (
              <li key={team.team_id}>
                <strong>
                  <bdi>{team.team_name}</bdi>
                </strong>
                {team.description && <p dir="auto">{team.description}</p>}
                <div className={styles.teamRate}>
                  <label>
                    {t('reportTaskRate')}
                    <strong>{percent(team.completion_rate / 100)}</strong>
                    <meter min={0} max={100} value={team.completion_rate} />
                  </label>
                  <div className={styles.rateScale} aria-hidden="true">
                    {[0, 25, 50, 75, 100].map((tick) => (
                      <span key={tick}>{percent(tick / 100)}</span>
                    ))}
                  </div>
                </div>
                {metrics([
                  [t('meetingParticipants'), number(team.members_count)],
                  [t('activeProjects'), number(team.active_projects_count)],
                  [
                    t('reportWorkloadShare'),
                    percent(team.workload_share_percentage / 100),
                  ],
                  [t('Tasks'), number(team.total_tasks)],
                  [t('completedTasks'), number(team.completed_tasks)],
                  [t('pendingTasks'), number(team.pending_tasks)],
                ])}
              </li>
            ))}
          </ul>
        ) : (
          <p>{t('noEntries')}</p>
        )}
      </Card>
    );
  }
  const month = new Intl.DateTimeFormat(locale, {
    month: 'short',
    timeZone: 'UTC',
  });
  const detail = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const rows = [...data.report.chart.data].sort(
    (a, b) => a.year - b.year || a.month_number - b.month_number,
  );
  const plot = (title: string, values: number[]) =>
    rows.length ? (
      <MonthlyPlot
        title={title}
        format={number}
        futureLabel={t('futurePeriod')}
        points={rows.map((row, index) => {
          const day = new Date(Date.UTC(2000, row.month_number - 1, 1));
          day.setUTCFullYear(row.year);
          return {
            label: month.format(day),
            detail: detail.format(day),
            value: values[index],
            future: row.is_future,
          };
        })}
      />
    ) : (
      <p>{t('noEntries')}</p>
    );
  if (data.kind === 'tasks') {
    const { summary, by_priority, by_status, chart } = data.report;
    return (
      <Card className={styles.chart}>
        <h2>{t('reportTaskRate')}</h2>
        {metrics([
          [t('reportTaskRate'), percent(summary.completion_rate / 100)],
          [t('reportOnTime'), percent(summary.on_time_completion_rate / 100)],
          [t('Tasks'), number(summary.total_tasks)],
          [t('reportOverdue'), number(summary.overdue_tasks)],
        ])}
        {summary.completed_tasks === 0 && (
          <p className={styles.scope}>{t('reportZeroBase')}</p>
        )}
        <h3>{t('priority')}</h3>
        {metrics(
          Object.entries(by_priority).map(([key, value]) => [
            enumLabel(key),
            number(value),
          ]),
        )}
        <h3>{t('status')}</h3>
        {metrics(
          Object.entries(by_status).map(([key, value]) => [
            enumLabel(key),
            number(value),
          ]),
        )}
        <h3>{t('createdTasks')}</h3>
        {plot(
          t('createdTasks'),
          [...chart.data]
            .sort((a, b) => a.year - b.year || a.month_number - b.month_number)
            .map((row) => row.created_tasks),
        )}
        <h3>{t('completedTasks')}</h3>
        {plot(
          t('completedTasks'),
          rows.map((row) => row.completed_tasks),
        )}
      </Card>
    );
  }
  const { summary, projects, chart } = data.report;
  return (
    <Card className={styles.chart}>
      <h2>{t('reportProjectProgress')}</h2>
      {metrics([
        [
          t('reportAverageCompletion'),
          percent(summary.average_completion_rate / 100),
        ],
        [t('Projects'), number(summary.total_projects)],
        [t('activeProjects'), number(summary.active_projects)],
        [t('reportDelayed'), number(summary.delayed_projects)],
        [t('Completed'), number(summary.completed_projects)],
        [t('On Hold'), number(summary.on_hold_projects)],
      ])}
      {projects.length ? (
        <ul className={styles.reportRows}>
          {projects.map((project) => (
            <li key={project.id}>
              <strong>
                <bdi>{project.name}</bdi> <bdi>#{number(project.id)}</bdi>
              </strong>
              <p>
                {enumLabel(project.status)} · {enumLabel(project.priority)}
                {project.is_delayed && <> · {t('reportDelayed')}</>}
              </p>
              {metrics([
                [t('progress'), percent(project.progress_percentage / 100)],
                [t('deadline'), date(new Date(project.deadline))],
                [t('projectTeams'), number(project.teams_count)],
                [t('Tasks'), number(project.tasks_count)],
                [t('completedTasks'), number(project.completed_tasks_count)],
              ])}
            </li>
          ))}
        </ul>
      ) : (
        <p>{t('noEntries')}</p>
      )}
      <h3>{t('Projects')}</h3>
      {plot(
        t('Projects'),
        [...chart.data]
          .sort((a, b) => a.year - b.year || a.month_number - b.month_number)
          .map((row) => row.projects),
      )}
      <h3>{t('completedTasks')}</h3>
      {plot(
        t('completedTasks'),
        rows.map((row) => row.completed_tasks),
      )}
    </Card>
  );
}
