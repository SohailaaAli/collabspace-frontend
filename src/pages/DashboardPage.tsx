import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { fetchDashboard } from '@/features/dashboard/api';
import { DashboardView } from '@/features/dashboard/DashboardView';

export function DashboardPage() {
  const dashboard = useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: ({ signal }) => fetchDashboard(signal),
    retry: false,
  });
  const forbidden =
    isAxiosError(dashboard.error) && dashboard.error.response?.status === 403;
  const state = dashboard.isPending
    ? { kind: 'loading' as const }
    : dashboard.isError
      ? { kind: forbidden ? ('forbidden' as const) : ('error' as const) }
      : dashboard.data;
  return (
    <DashboardView
      state={state}
      retry={() => {
        void dashboard.refetch();
      }}
    />
  );
}
