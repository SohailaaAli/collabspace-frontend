import { z } from 'zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/shared/api/client';
import { mutationResult, readResource } from '@/shared/api/resource';

export const statuses = [
  'Planning',
  'In Progress',
  'On Hold',
  'Completed',
] as const;
export const priorities = ['Low', 'Medium', 'High', 'Critical'] as const;
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const positive = count.min(1);
const projectRow = z.object({
  id: positive,
  name: z.string().trim().min(1),
  description: z.string().nullish(),
  start_date: z.iso.date().nullish(),
  deadline: z.iso.date().nullish(),
  status: z.string().nullish(),
  priority: z.string().nullish(),
  progress_percentage: z.number().min(0).max(100),
  files_count: count,
  teams: z.array(z.unknown()),
});
const projectPage = z.object({
  success: z.literal(true),
  data: z.object({
    data: z.array(projectRow),
    meta: z.object({
      current_page: positive,
      last_page: positive,
      per_page: positive,
      total: count,
    }),
  }),
});

export function decodeProjectPage(payload: unknown) {
  return projectPage.parse(payload).data;
}

export type ProjectRow = z.infer<typeof projectRow>;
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

const projectLists = ['projects', 'list'] as const;

export function useProjects(
  filters: ProjectFilters,
  options?: { enabled: boolean; refetchOnMount: boolean },
) {
  return useQuery({
    queryKey: [...projectLists, filters],
    ...options,
    retry: false,
    queryFn: async ({ signal }) => {
      const result = await apiClient.get<unknown>('/api/v1/projects', {
        signal,
        params: {
          page: filters.page,
          per_page: 15,
          sort: 'newest',
          search: filters.search || undefined,
          status: filters.status || undefined,
          priority: filters.priority || undefined,
        },
      });
      return result.status === 204 ? null : decodeProjectPage(result.data);
    },
  });
}

export function useProjectSummary(id: number | undefined) {
  const client = useQueryClient();
  const match = client
    .getQueriesData<ReturnType<typeof decodeProjectPage> | null>({
      queryKey: projectLists,
    })
    .filter(([key]) => client.getQueryState(key)?.status === 'success')
    .sort(
      ([a], [b]) =>
        (client.getQueryState(b)?.dataUpdatedAt ?? 0) -
        (client.getQueryState(a)?.dataUpdatedAt ?? 0),
    )
    .find(([, page]) => page?.data.some((row) => row.id === id));
  // This cache prefix is written only by useProjects with the filters at index 2.
  const filters = match?.[0][2] as ProjectFilters | undefined;
  const directory = useProjects(
    filters ?? { page: 1, search: '', status: '', priority: '' },
    {
      enabled: id !== undefined,
      refetchOnMount: !match || !!client.getQueryState(match[0])?.isInvalidated,
    },
  );
  return directory;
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
