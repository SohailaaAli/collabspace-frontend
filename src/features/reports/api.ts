import { useQuery } from '@tanstack/react-query';
import { apiClient, startupRequestTimeoutMs } from '@/shared/api/client';
import { decodePersonalProductivity } from './productivity';
import { decodeAggregateReport } from './aggregate';

type ReportScope =
  | { kind: 'projects' | 'tasks' | 'teams' | 'personal' }
  | { kind: 'member'; id: number };

export function useReport(scope: ReportScope, enabled = true) {
  const path =
    scope.kind === 'member'
      ? 'users/' + scope.id
      : scope.kind === 'personal'
        ? 'users'
        : scope.kind;
  return useQuery({
    enabled,
    queryKey: ['reports', path],
    retry: false,
    // Offline browsers should reach the same recoverable error as a failed request.
    networkMode: 'always',
    queryFn: async ({ signal }) => {
      const { data, status } = await apiClient.get<unknown>(
        '/api/v1/reports/' + path,
        {
          signal,
          timeout: startupRequestTimeoutMs,
        },
      );
      if (status === 204) return 'empty' as const;
      if (
        data &&
        typeof data === 'object' &&
        'success' in data &&
        data.success === false
      )
        throw new Error('Report request rejected');
      if (scope.kind === 'personal') {
        const report = decodePersonalProductivity(data);
        return report
          ? { kind: 'personal' as const, report }
          : ('unmapped' as const);
      }
      return scope.kind === 'member'
        ? ('unmapped' as const)
        : (decodeAggregateReport(scope.kind, data) ?? 'unmapped');
    },
  });
}
