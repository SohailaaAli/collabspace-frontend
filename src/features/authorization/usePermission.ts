import { useSession } from '@/features/auth/session-context';
import { canAccess } from './policy';
import type { Permission } from './policy';

export function usePermission(permission: Permission) {
  const { status, profile } = useSession();
  return (
    status === 'authenticated' && canAccess(permission, profile?.user.roles)
  );
}
