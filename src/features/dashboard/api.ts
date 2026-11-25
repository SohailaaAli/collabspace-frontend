import { apiClient } from '@/shared/api/client';

export async function fetchDashboard(
  signal: AbortSignal,
): Promise<'empty' | 'unmapped'> {
  // The collection documents the method and path but supplies no response field definitions.
  const response = await apiClient.get<unknown>('/api/v1/dashboard', {
    signal,
  });
  return response.status === 204 ? 'empty' : 'unmapped';
}
