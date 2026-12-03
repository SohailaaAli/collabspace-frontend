import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { DashboardRejection, fetchDashboard } from '@/features/dashboard/api';
import { DashboardView } from '@/features/dashboard/DashboardView';

export function DashboardPage() {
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
  );
}
