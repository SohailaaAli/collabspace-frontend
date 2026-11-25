import { z } from 'zod';
import { apiClient } from '@/shared/api/client';

const confirmation = z.object({ success: z.literal(true) });
const delivery = confirmation.extend({
  data: z.object({ expires_in_minutes: z.number().positive() }),
});

export async function requestReset(email: string) {
  const { data } = await apiClient.post<unknown>(
    '/api/v1/auth/forgot-password',
    { email },
  );
  return delivery.parse(data).data;
}

export async function verifyReset(email: string, otp: string) {
  const { data } = await apiClient.post<unknown>(
    '/api/v1/auth/verify-reset-otp',
    { email, otp },
  );
  confirmation.parse(data);
}

export async function resetPassword(
  email: string,
  otp: string,
  password: string,
  password_confirmation: string,
) {
  const { data } = await apiClient.post<unknown>(
    '/api/v1/auth/reset-password',
    { email, otp, password, password_confirmation },
  );
  confirmation.parse(data);
}
