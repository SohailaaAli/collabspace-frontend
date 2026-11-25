import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/shared/api/client';
import { mutationResult, readResource } from '@/shared/api/resource';

export function useProjectTeams(id: number) {
  return useQuery({
    queryKey: ['projects', id, 'teams'],
    retry: false,
    queryFn: ({ signal }) =>
      readResource('/api/v1/projects/' + id + '/teams', signal),
  });
}
export async function assignTeam(id: number, team: number) {
  return mutationResult(
    await apiClient.post<unknown>('/api/v1/projects/' + id + '/teams', {
      team_ids: [team],
    }),
  );
}
export async function removeTeam(id: number, team: number) {
  return mutationResult(
    await apiClient.delete<unknown>(
      '/api/v1/projects/' + id + '/teams/' + team,
    ),
  );
}
