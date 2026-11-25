import { z } from 'zod';

export const profileSchema = z.object({
  success: z.literal(true),
  message: z.string(),
  data: z.object({
    user: z
      .object({
        id: z.union([z.number(), z.string()]),
        name: z.string().trim().min(1),
        email: z.email(),
        avatar_url: z.string().nullable(),
        roles: z.array(z.unknown()),
        permissions: z.array(z.unknown()),
        status: z.union([z.string(), z.boolean(), z.number()]).nullable(),
      })
      .passthrough(),
    stats: z.unknown(),
    recent_activities: z.unknown(),
    teams: z.unknown(),
    projects: z.unknown(),
  }),
});

export type SessionProfile = z.infer<typeof profileSchema>['data'];

export function avatarSource(value: string | null) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}
