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
const projectOption = projectRow.pick({
  id: true,
  name: true,
  start_date: true,
  deadline: true,
});
const optionsPage = z.object({
  success: z.literal(true),
  data: z.object({ data: z.array(z.unknown()) }),
});
export function useProjectOptions(search: string) {
  return useQuery({
    queryKey: ['projects', 'options', search],
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<unknown>('/api/v1/projects', {
        signal,
        params: {
          page: 1,
          per_page: 15,
          sort: 'newest',
          search: search || undefined,
        },
      });
      if (response.status === 204) return [];
      return optionsPage.parse(response.data).data.data.flatMap((value) => {
        const parsed = projectOption.safeParse(value);
        return parsed.success ? [parsed.data] : [];
      });
    },
  });
}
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

async function readProjects(filters: ProjectFilters, signal: AbortSignal) {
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
}

export function useProjects(filters: ProjectFilters) {
  return useQuery({
    queryKey: [...projectLists, filters],
    retry: false,
    queryFn: ({ signal }) => readProjects(filters, signal),
  });
}

export async function findProjectSummary(id: number, signal: AbortSignal) {
  for (let page = 1; ; page += 1) {
    const result = await readProjects(
      { page, search: '', status: '', priority: '' },
      signal,
    );
    if (!result) return null;
    if (result.meta.current_page !== page)
      throw new Error('Unexpected project page');
    const match = result.data.find((row) => row.id === id);
    if (match) return match;
    if (page >= result.meta.last_page) return null;
  }
}

export function useProjectSummary(id: number | undefined) {
  const client = useQueryClient();
  const match = client
    .getQueriesData<ReturnType<typeof decodeProjectPage> | null>({
      queryKey: projectLists,
    })
    .filter(([key]) => {
      const state = client.getQueryState(key);
      return state?.status === 'success' && !state.isInvalidated;
    })
    .sort(
      ([a], [b]) =>
        (client.getQueryState(b)?.dataUpdatedAt ?? 0) -
        (client.getQueryState(a)?.dataUpdatedAt ?? 0),
    )
    .find(([, page]) => page?.data.some((row) => row.id === id));
  return useQuery({
    queryKey: ['projects', id, 'summary'],
    enabled: id !== undefined,
    retry: false,
    initialData: match?.[1]?.data.find((row) => row.id === id),
    refetchOnMount: match ? false : true,
    queryFn: ({ signal }) => findProjectSummary(positive.parse(id), signal),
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

const projectUpdate = z.object({
  name: z.string().trim().min(1).max(255),
  priority: z.enum(priorities),
  status: z.enum(statuses),
});

export async function updateProject(id: number, fields: unknown) {
  return mutationResult(
    await apiClient.put<unknown>(
      '/api/v1/projects/' + positive.parse(id),
      projectUpdate.parse(fields),
    ),
  );
}
