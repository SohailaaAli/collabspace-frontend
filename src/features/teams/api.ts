import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiClient } from '@/shared/api/client';
import { mutationResult, readResource } from '@/shared/api/resource';

const teamInput = z.object({
  name: z.string().trim().min(1).max(255),
  description: z.string().trim().max(1000).optional(),
});

export function useTeamDirectory(search: string) {
  return useQuery({
    queryKey: ['teams', 'directory', search],
    retry: false,
    queryFn: ({ signal }) =>
      readResource('/api/v1/teams', signal, {
        page: 1,
        per_page: 15,
        search: search || undefined,
      }),
  });
}

export async function createTeam(input: unknown) {
  return mutationResult(
    await apiClient.post<unknown>('/api/v1/teams', teamInput.parse(input)),
  );
}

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
