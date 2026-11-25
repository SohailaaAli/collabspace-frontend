import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/shared/api/client';
import { mutationResult, readResource } from '@/shared/api/resource';

export const statuses = [
  'Planning',
  'In Progress',
  'On Hold',
  'Completed',
] as const;
export const priorities = ['Low', 'Medium', 'High', 'Critical'] as const;
export const projectInput = z
  .object({
    name: z.string().trim().min(1).max(255),
    description: z.string().trim().optional(),
    start_date: z.iso.date().optional(),
    deadline: z.iso.date().optional(),
    priority: z.enum(priorities),
    status: z.enum(statuses).optional(),
  })
  .refine(
    (value) =>
      !value.start_date ||
      !value.deadline ||
      value.deadline >= value.start_date,
  );

export type ProjectFilters = {
  page: number;
  search: string;
  status: string;
  priority: string;
};

export function useProjects(filters: ProjectFilters) {
  return useQuery({
    queryKey: ['projects', 'list', filters],
    retry: false,
    queryFn: ({ signal }) =>
      readResource('/api/v1/projects', signal, {
        page: filters.page,
        per_page: 15,
        sort: 'newest',
        search: filters.search || undefined,
        status: filters.status || undefined,
        priority: filters.priority || undefined,
      }),
  });
}

export function useProject(id: number, enabled: boolean) {
  return useQuery({
    queryKey: ['projects', id, 'overview'],
    enabled,
    retry: false,
    queryFn: ({ signal }) =>
      readResource('/api/v1/projects/' + id + '/overview', signal),
  });
}

export async function createProject(input: z.infer<typeof projectInput>) {
  return mutationResult(
    await apiClient.post<unknown>(
      '/api/v1/projects',
      projectInput.parse(input),
    ),
  );
}
