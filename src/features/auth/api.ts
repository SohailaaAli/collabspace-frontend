import { isAxiosError } from 'axios';
import { apiClient } from '@/shared/api/client';
import { fieldErrorsSchema, tokenResponseSchema } from './schemas';
import type { SignInValues, SignUpValues } from './schemas';

import { profileSchema } from './profile';

const base = '/api/v1/auth';

export class AuthContractError extends Error {}
export class AuthBusyError extends Error {}

function readToken(body: unknown) {
  const parsed = tokenResponseSchema.safeParse(body);
  if (!parsed.success)
    throw new AuthContractError(
      'The server returned an unrecognized session response.',
    );
  return parsed.data.data.token;
}

export async function login(input: SignInValues): Promise<string> {
  const response = await apiClient.post<unknown>(base + '/login', input);
  return readToken(response.data);
}

export async function registerAccount(
  input: Omit<SignUpValues, 'remember'>,
): Promise<string> {
  const response = await apiClient.post<unknown>(base + '/register', input);
  return readToken(response.data);
}

export async function verifySession(token: string, signal?: AbortSignal) {
  const response = await apiClient.get<unknown>(base + '/me', {
    signal,
    headers: { Authorization: 'Bearer ' + token },
  });
  const profile = profileSchema.safeParse(response.data);
  if (profile.success) return profile.data.data;
  if (
    !response.data ||
    typeof response.data !== 'object' ||
    Array.isArray(response.data) ||
    ('success' in response.data && response.data.success !== true)
  ) {
    throw new AuthContractError(
      'The server returned an unrecognized profile response.',
    );
  }
}

export async function revokeSession(token: string): Promise<void> {
  await apiClient.post<unknown>(base + '/logout', undefined, {
    headers: { Authorization: 'Bearer ' + token },
  });
}

export function isUnauthorized(error: unknown) {
  return isAxiosError(error) && error.response?.status === 401;
}

export function isAccessDenied(error: unknown) {
  return (
    isUnauthorized(error) ||
    (isAxiosError(error) && error.response?.status === 403)
  );
}

export function authFailure(error: unknown, mode: 'sign-in' | 'sign-up') {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  const fields =
    status === 422 && isAxiosError(error)
      ? fieldErrorsSchema.safeParse(error.response?.data)
      : null;
  const message =
    error instanceof AuthContractError
      ? error.message
      : error instanceof AuthBusyError
        ? 'An authentication request is already in progress.'
        : status === 429
          ? 'Too many attempts. Wait a moment and try again.'
          : status === 403
            ? 'The server denied access to this account.'
            : status === 401 && mode === 'sign-in'
              ? 'The email or password was not accepted.'
              : status === 422
                ? 'Check your details and try again.'
                : isAxiosError(error) && !error.response
                  ? 'Unable to reach the server. Check your connection and try again.'
                  : mode === 'sign-up'
                    ? 'We could not confirm your registration. If your account was created, try signing in.'
                    : 'Unable to sign in. Try again.';
  return { message, fields: fields?.success ? fields.data.errors : {} };
}
