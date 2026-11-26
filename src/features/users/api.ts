import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/shared/api/client';
import { mutationResult } from '@/shared/api/resource';
import {
  decodeUser,
  decodeUsers,
  userCreate,
  userId,
  userUpdate,
} from './model';

const endpoint = '/api/v1/users';
export const userInvalidations = [
  ['users'],
  ['dashboard'],
  ['projects'],
  ['tasks'],
  ['teams'],
] as const;

function userPath(id: number) {
  return endpoint + '/' + userId.parse(id);
}

export function useUsers() {
  return useQuery({
    queryKey: ['users', 'list'],
    retry: false,
    queryFn: async ({ signal }) => {
      const result = await apiClient.get<unknown>(endpoint, {
        signal,
        params: { per_page: 15 },
      });
      return result.status === 204
        ? { users: [], incomplete: false }
        : decodeUsers(result.data);
    },
  });
}

export function useUser(id: number) {
  return useQuery({
    queryKey: ['users', 'detail', id],
    retry: false,
    queryFn: async ({ signal }) => {
      const result = await apiClient.get<unknown>(userPath(id), { signal });
      return result.status === 204
        ? ('empty' as const)
        : (decodeUser(result.data, id) ?? ('unmapped' as const));
    },
  });
}

export async function createUser(input: unknown) {
  return mutationResult(
    await apiClient.post<unknown>(endpoint, userCreate.parse(input)),
  );
}

export async function updateUser(id: number, input: unknown) {
  return mutationResult(
    await apiClient.put<unknown>(userPath(id), userUpdate.parse(input)),
  );
}

export async function deleteUser(id: number) {
  return mutationResult(await apiClient.delete<unknown>(userPath(id)));
}
