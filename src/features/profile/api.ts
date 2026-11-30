import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiClient } from '@/shared/api/client';
import { mutationResult } from '@/shared/api/resource';
import { parseFilePage } from '@/features/files/model';
import { decodeTasks } from '@/features/tasks/model';

const profileFields = z.object({
  name: z.string().trim().min(1).max(255),
  job_title: z.string().trim(),
  phone: z.string().trim(),
  years_of_experience: z.string().regex(/^\d*$/),
});
const allowedImages = ['image/jpeg', 'image/png', 'image/webp'];

export async function validateAvatar(file: File) {
  z.number()
    .positive()
    .max(2 * 1024 * 1024)
    .parse(file.size);
  z.string()
    .refine((type) => allowedImages.includes(type))
    .parse(file.type);
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file);
  } catch {
    z.literal(true).parse(false);
    return;
  }
  try {
    z.number().positive().max(4000).parse(image.width);
    z.number().positive().max(4000).parse(image.height);
  } finally {
    image.close();
  }
}

export async function updateProfile(input: FormData) {
  const values = profileFields.parse(Object.fromEntries(input));
  const body = new FormData();
  for (const [field, value] of Object.entries(values)) body.set(field, value);
  const avatar = input.get('avatar');
  if (avatar instanceof File && avatar.name) {
    await validateAvatar(avatar);
    body.set('avatar', avatar);
  }
  const result = await apiClient.post('/api/v1/auth/profile', body);
  return mutationResult(result);
}

export async function removeAvatar() {
  return mutationResult(await apiClient.delete('/api/v1/auth/profile/avatar'));
}

export function useMyTasks() {
  return useQuery({
    queryKey: ['tasks', 'mine'],
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<unknown>(
        '/api/v1/auth/profile/tasks',
        { signal },
      );
      return response.status === 204
        ? { tasks: [], incomplete: false }
        : decodeTasks(
            z
              .object({ success: z.literal(true), data: z.unknown() })
              .parse(response.data),
            false,
          );
    },
  });
}

export function useMyFiles() {
  return useQuery({
    queryKey: ['files', 'mine'],
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<unknown>(
        '/api/v1/auth/profile/files',
        { signal },
      );
      if (response.status === 204) return { rows: [], incomplete: false };
      try {
        return { rows: parseFilePage(response.data).data, incomplete: false };
      } catch (error) {
        if (!(error instanceof z.ZodError)) throw error;
        if (
          z.object({ success: z.literal(false) }).safeParse(response.data)
            .success
        )
          throw error;
        return { rows: [], incomplete: true };
      }
    },
  });
}
