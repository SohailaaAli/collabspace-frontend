import type { ReactNode } from 'react';
import { Outlet } from 'react-router';
import { useLocale } from '@/shared/locale';
import { StateMessage } from '@/shared/ui';
import type { Permission } from './policy';
import { usePermission } from './usePermission';

export function Access({
  permission,
  children,
  fallback = null,
}: {
  permission: Permission;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  return usePermission(permission) ? children : fallback;
}

export function RequirePermission({ permission }: { permission: Permission }) {
  const { t } = useLocale();
  return (
    <Access
      permission={permission}
      fallback={<StateMessage kind="error" title={t('accessDenied')} />}
    >
      <Outlet />
    </Access>
  );
}
