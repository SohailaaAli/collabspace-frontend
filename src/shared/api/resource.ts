import { isAxiosError } from 'axios';
import { z } from 'zod';
import { apiClient } from './client';

const envelope = z.object({ success: z.boolean() });
export const resourceId = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.number().int().positive().max(Number.MAX_SAFE_INTEGER));

export async function readResource(
  path: string,
  signal: AbortSignal,
  params?: object,
) {
  const { data, status } = await apiClient.get<unknown>(path, {
    signal,
    params,
  });
  const parsed = envelope.safeParse(data);
  if (parsed.success && !parsed.data.success)
    throw new Error('Request rejected');
  if (import.meta.env.DEV && import.meta.env.MODE !== 'test' && status !== 204)
    console.debug('Resource response has no verified decoder.', path, status);
  return status === 204 ? ('empty' as const) : ('unmapped' as const);
}

export function mutationResult({
  status,
  data,
}: {
  status: number;
  data: unknown;
}) {
  const parsed = envelope.safeParse(data);
  if (parsed.success && !parsed.data.success)
    throw new Error('Request rejected');
  return parsed.success || status === 201 || status === 204
    ? ('confirmed' as const)
    : ('unconfirmed' as const);
}

export function forbidden(error: unknown) {
  return isAxiosError(error) && error.response?.status === 403;
}

export function recoverable(error: unknown) {
  if (!isAxiosError(error)) return false;
  const status = error.response?.status;
  return !status || status === 408 || status >= 500;
}
