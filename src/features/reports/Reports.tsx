import { Link, useSearchParams } from 'react-router';
import { usePermission } from '@/features/authorization/usePermission';
import { resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import type { TranslationKey } from '@/shared/locale';
import { Card, StateMessage } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import styles from './reports.module.css';
import { useReport } from './api';
import { ProductivityReport } from './ProductivityReport';
import { AggregateReport } from './AggregateReport';

const metrics = [
  ['tasks', 'reportTaskRate'],
  ['projects', 'reportProjectRate'],
  ['teams', 'reportTeamRate'],
] as const;

function ReportCard({
  title,
  query,
  chart = false,
  description,
}: {
  title: TranslationKey;
  query: Parameters<typeof ResourceFeedback>[0]['query'];
  chart?: boolean;
  description?: TranslationKey;
}) {
  const { t } = useLocale();
  return (
    <Card className={chart ? styles.chart : styles.metric}>
      <h2>{t(title)}</h2>
      {description && <p className={styles.scope}>{t(description)}</p>}
      <div className={styles.status}>
        <ResourceFeedback query={query} unavailable="reportUnavailable" />
      </div>
    </Card>
  );
}

export function Reports() {
  const { t } = useLocale();
  const [params] = useSearchParams();
  const memberParam = params.get('member');
  const member = resourceId.safeParse(memberParam);
  const allowed = usePermission('viewMemberProductivity');
  if (memberParam === null) return <WorkspaceReports />;
  return (
    <section
      className={styles.reports}
      aria-label={t('reportMemberProductivity')}
    >
      <Link className={styles.link} to="/reports">
        {t('Reports')}
      </Link>
      {member.success && allowed ? (
        <MemberReport key={member.data} id={member.data} />
      ) : (
        <StateMessage
          kind="error"
          title={t(allowed ? 'checkDetails' : 'accessDenied')}
        />
      )}
    </section>
  );
}

function WorkspaceReports() {
  const { t } = useLocale();
  const tasks = useReport({ kind: 'tasks' });
  const projects = useReport({ kind: 'projects' });
  const teams = useReport({ kind: 'teams' });
  const personal = useReport({ kind: 'personal' });
  const queries = { tasks, projects, teams };
  const showAggregate = (query: ReturnType<typeof useReport>) =>
    !query.isError &&
    typeof query.data === 'object' &&
    query.data.kind !== 'personal';
  return (
    <section aria-label={t('Reports')} className={styles.reports}>
      {!personal.isError &&
      typeof personal.data === 'object' &&
      personal.data.kind === 'personal' ? (
        <ProductivityReport report={personal.data.report} />
      ) : (
        <ReportCard
          title="reportWorkerActivity"
          description="reportPersonalScope"
          query={feedback(personal)}
          chart
        />
      )}
      <div className={styles.metrics}>
        {metrics.map(([kind, label]) => {
          const query = queries[kind];
          const data = query.data;
          return !query.isError &&
            typeof data === 'object' &&
            data.kind !== 'personal' ? (
            <AggregateReport key={kind} data={data} />
          ) : (
            <ReportCard key={kind} title={label} query={feedback(query)} />
          );
        })}
      </div>
      <div className={styles.charts}>
        {!showAggregate(tasks) && (
          <ReportCard
            title="reportTaskDeadline"
            query={feedback(tasks)}
            chart
          />
        )}
        {!showAggregate(projects) && (
          <ReportCard
            title="reportProjectProgress"
            query={feedback(projects)}
            chart
          />
        )}
        <Card className={styles.chart}>
          <h2>{t('reportDetailed')}</h2>
          <div className={styles.status}>
            <StateMessage
              kind="empty"
              title={t('reportSubmissionUnavailable')}
            />
          </div>
        </Card>
      </div>
    </section>
  );
}
function MemberReport({ id }: { id: number }) {
  const query = useReport({ kind: 'member', id });
  return (
    <ReportCard
      title="reportMemberProductivity"
      query={feedback(query)}
      chart
    />
  );
}

function feedback(query: ReturnType<typeof useReport>) {
  return {
    ...query,
    data: typeof query.data === 'string' ? query.data : undefined,
  };
}
