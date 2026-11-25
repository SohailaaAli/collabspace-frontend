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
  const kind = dashboard.isPending
    ? 'loading'
    : dashboard.isError
      ? forbidden
        ? 'forbidden'
        : 'error'
      : dashboard.data;
  return (
    <DashboardView
      state={{ kind }}
      retry={() => {
        void dashboard.refetch();
      }}
    />
  );
}
