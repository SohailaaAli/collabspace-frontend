import { z } from 'zod';
import { resourceId } from '@/shared/api/resource';
import { systemRoles } from '@/features/authorization/policy';

export const userStatuses = ['active', 'inactive'] as const;
export const userId = z.union([
  z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  resourceId,
]);
const role = z.enum(systemRoles);
const status = z.enum(userStatuses);
const jobTitle = z.string().trim().min(1);
const experience = z.number().int().nonnegative();

export const userUpdate = z.object({ role, status, job_title: jobTitle });
export const userCreate = userUpdate.extend({
  name: z.string().trim().min(1),
  email: z.string().trim().pipe(z.email()),
  password: z.string().min(1),
  years_of_experience: experience.optional(),
});

const record = z.object({
  id: userId,
  name: z.string().min(1),
  email: z.email(),
  role: z.unknown().optional(),
  roles: z.unknown().optional(),
  status: z.unknown().optional(),
  job_title: z.unknown().optional(),
  years_of_experience: z.unknown().optional(),
});
const envelope = z.object({
  success: z.boolean(),
  data: z.unknown().optional(),
});
const collection = z.object({ items: z.array(z.unknown()) });

function readPayload(raw: unknown) {
  const parsed = envelope.safeParse(raw);
  if (parsed.success && !parsed.data.success)
    throw new Error('Request rejected');
  return parsed.success ? parsed.data.data : raw;
}

function parseUser(raw: unknown) {
  const parsed = record.safeParse(raw);
  if (!parsed.success) return;
  const row = parsed.data;
  const singleton =
    Array.isArray(row.roles) && row.roles.length === 1
      ? row.roles[0]
      : undefined;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: role.safeParse(row.role ?? singleton).data,
    status: status.safeParse(row.status).data,
    jobTitle: z.string().safeParse(row.job_title).data,
    experience: experience.safeParse(row.years_of_experience).data,
  };
}

export type UserRecord = NonNullable<ReturnType<typeof parseUser>>;

export function decodeUser(raw: unknown, id: number) {
  const user = parseUser(readPayload(raw));
  return user?.id === id ? user : undefined;
}

export function decodeUsers(raw: unknown) {
  const payload = readPayload(raw);
  const parsed = collection.safeParse(
    Array.isArray(payload) ? { items: payload } : payload,
  );
  const users: UserRecord[] = [];
  if (!parsed.success) return { users, incomplete: true };
  const identifiers = new Set<number>();
  let incomplete = false;
  for (const rawUser of parsed.data.items) {
    const user = parseUser(rawUser);
    if (!user || identifiers.has(user.id)) {
      incomplete = true;
      continue;
    }
    users.push(user);
    identifiers.add(user.id);
  }
  return { users, incomplete };
}
