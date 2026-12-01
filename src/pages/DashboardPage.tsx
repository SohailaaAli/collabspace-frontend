import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { DashboardRejection, fetchDashboard } from '@/features/dashboard/api';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { Access } from '@/features/authorization/Access';
import { useLocale } from '@/shared/locale';
import { Link } from 'react-router';
import styles from '@/features/dashboard/dashboard.module.css';

export function DashboardPage() {
  const { t } = useLocale();
  const dashboard = useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: ({ signal }) => fetchDashboard(signal),
    retry: false,
    // Allow the request to report an offline error instead of pausing startup.
    networkMode: 'always',
  });
  const forbidden =
    isAxiosError(dashboard.error) && dashboard.error.response?.status === 403;
  const state = dashboard.isPending
    ? { kind: 'loading' as const }
    : dashboard.isError
      ? { kind: forbidden ? ('forbidden' as const) : ('error' as const) }
      : dashboard.data;
  const status = isAxiosError(dashboard.error)
    ? dashboard.error.response?.status
    : undefined;
  const recoverable =
    state.kind === 'error' &&
    !(dashboard.error instanceof DashboardRejection) &&
    (status === undefined || status === 408 || status >= 500);
  return (
    <>
      <DashboardView
        state={state}
        retry={
          recoverable
            ? () => {
                void dashboard.refetch();
              }
            : undefined
        }
      />
      <Access permission="manageUsers">
        <p className={styles.adminAction}>
          <Link to="/admin/users">{t('userManagement')}</Link>
        </p>
      </Access>
    </>
  );
}
