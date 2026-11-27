import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { usePermission } from '@/features/authorization/usePermission';
import { readResource, resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import type { TranslationKey } from '@/shared/locale';
import { Card, StateMessage } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import styles from './reports.module.css';

type Report = 'projects' | 'tasks' | 'teams' | 'users';
const metrics = [
  ['tasks', 'reportTaskRate'],
  ['projects', 'reportProjectRate'],
  ['teams', 'reportTeamRate'],
] as const;

function ReportCard({
  title,
  query,
  chart = false,
}: {
  title: TranslationKey;
  query: Parameters<typeof ResourceFeedback>[0]['query'];
  chart?: boolean;
}) {
  const { t } = useLocale();
  return (
    <Card className={chart ? styles.chart : styles.metric}>
      <h2>{t(title)}</h2>
      <ResourceFeedback query={query} unavailable="reportUnavailable" />
    </Card>
  );
}

function useReport(kind: Report, member?: number, enabled = true) {
  return useQuery({
    queryKey: ['reports', kind, member],
    retry: false,
    enabled,
    queryFn: ({ signal }) =>
      readResource(
        '/api/v1/reports/' + kind + (member === undefined ? '' : '/' + member),
        signal,
      ),
  });
}

export function Reports() {
  const { t } = useLocale();
  const [params] = useSearchParams();
  const memberParam = params.get('member');
  const member = resourceId.safeParse(memberParam);
  const allowed = usePermission('viewMemberProductivity');
  const tasks = useReport('tasks');
  const projects = useReport('projects');
  const teams = useReport('teams');
  const users = useReport('users', undefined, memberParam === null);
  const queries = { tasks, projects, teams };
  return (
    <section aria-label={t('Reports')} className={styles.reports}>
      <div className={styles.metrics}>
        {metrics.map(([kind, label]) => (
          <ReportCard key={kind} title={label} query={queries[kind]} />
        ))}
      </div>
      <div className={styles.charts}>
        <ReportCard title="reportTaskDeadline" query={tasks} chart />
        <ReportCard title="reportProjectProgress" query={projects} chart />
        {member.success && allowed ? (
          <MemberReport id={member.data} />
        ) : memberParam === null ? (
          <ReportCard title="reportWorkerActivity" query={users} chart />
        ) : (
          <Card className={styles.chart}>
            <h2>{t('reportMemberProductivity')}</h2>
            <StateMessage
              kind="error"
              title={t(allowed ? 'checkDetails' : 'accessDenied')}
            />
            <Link to="/reports">{t('Reports')}</Link>
          </Card>
        )}
        <Card className={styles.chart}>
          <h2>{t('reportDetailed')}</h2>
          <p>{t('reportSubmissionUnavailable')}</p>
          <Link to="/ask-ai">{t('askAI')}</Link>
        </Card>
      </div>
    </section>
  );
}
function MemberReport({ id }: { id: number }) {
  const query = useReport('users', id);
  return <ReportCard title="reportMemberProductivity" query={query} chart />;
}
