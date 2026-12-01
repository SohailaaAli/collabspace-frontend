import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiClient } from '@/shared/api/client';
import {
  assertRequestedPage,
  laravelListPage,
} from '@/shared/api/laravel-page';
import { mutationResult } from '@/shared/api/resource';

const teamInput = z.object({
  name: z.string().trim().min(1).max(255),
  description: z.string().trim().max(1000).optional(),
});

const idSchema = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const count = z.number().int().nonnegative();
const percent = z.number().min(0).max(100);
const member = z.object({
  id: idSchema,
  name: z.string(),
  avatar_url: z.string().nullish(),
  role_in_team: z.string(),
  is_leader: z.boolean(),
});
const team = z.object({
  id: idSchema,
  name: z.string(),
  description: z.string().nullish(),
  members_count: z.number().int().nonnegative(),
  active_projects_count: z.number().int().nonnegative(),
  members: z.array(member),
});
export type Team = z.infer<typeof team>;
const projectTeam = team.pick({ id: true, name: true }).extend({
  completion_percentage: percent,
  total_tasks: count,
  completed_tasks: count,
  members: z.array(
    member.extend({
      tasks_completed: count,
      tasks_total: count,
      tasks_ratio: z.string(),
      progress_percentage: percent,
    }),
  ),
});
export type ProjectTeam = z.infer<typeof projectTeam>;
const projectRoster = z.object({
  success: z.literal(true),
  data: z.array(projectTeam),
});

export function decodeProjectTeams(payload: unknown) {
  return projectRoster.safeParse(payload);
}
const pageSchema = laravelListPage(team);
export function useTeamDirectory(search: string, page = 1) {
  return useQuery({
    queryKey: ['teams', 'directory', search, page],
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<unknown>('/api/v1/teams', {
        signal,
        params: {
          page,
          per_page: 15,
          search: search || undefined,
        },
      });
      if (response.status === 204) return null;
      const decoded = pageSchema.parse(response.data).data;
      assertRequestedPage(decoded.meta, page);
      return decoded;
    },
  });
}
export function useTeamRoles() {
  return useQuery({
    queryKey: ['teams', 'roles'],
    retry: false,
    queryFn: async ({ signal }) =>
      z
        .object({
          success: z.literal(true),
          data: z.object({
            roles: z.array(z.object({ value: z.string().min(1) })),
          }),
        })
        .parse(
          (await apiClient.get<unknown>('/api/v1/team-roles', { signal })).data,
        ).data.roles,
  });
}
export async function updateTeamMember(id: number, user: number, role: string) {
  return mutationResult(
    await apiClient.post<unknown>(
      '/api/v1/teams/' + idSchema.parse(id) + '/members',
      {
        members: [
          {
            user_id: idSchema.parse(user),
            role_in_team: z.string().min(1).parse(role),
          },
        ],
      },
    ),
  );
}
export async function removeTeamMember(id: number, user: number) {
  return mutationResult(
    await apiClient.delete<unknown>(
      '/api/v1/teams/' +
        idSchema.parse(id) +
        '/members/' +
        idSchema.parse(user),
    ),
  );
}

export async function createTeam(input: unknown) {
  return mutationResult(
    await apiClient.post<unknown>('/api/v1/teams', teamInput.parse(input)),
  );
}

export function useProjectTeams(id?: number) {
  return useQuery({
    queryKey: ['projects', id, 'teams'],
    enabled: id !== undefined,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<unknown>(
        '/api/v1/projects/' + idSchema.parse(id) + '/teams',
        { signal },
      );
      if (response.status === 204) return { state: 'empty' as const, rows: [] };
      if (
        z.object({ success: z.literal(false) }).safeParse(response.data).success
      )
        throw new Error('Request rejected');
      const result = decodeProjectTeams(response.data);
      return result.success
        ? { state: 'empty' as const, rows: result.data.data }
        : { state: 'unmapped' as const, rows: [] };
    },
  });
}
export async function assignTeam(id: number, team: number) {
  return mutationResult(
    await apiClient.post<unknown>(
      '/api/v1/projects/' + idSchema.parse(id) + '/teams',
      {
        team_ids: [idSchema.parse(team)],
      },
    ),
  );
}
export async function removeTeam(id: number, team: number) {
  return mutationResult(
    await apiClient.delete<unknown>(
      '/api/v1/projects/' +
        idSchema.parse(id) +
        '/teams/' +
        idSchema.parse(team),
    ),
  );
}
