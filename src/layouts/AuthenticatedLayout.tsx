import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useLocale } from '@/shared/locale';
import { avatarSource } from '@/features/auth/profile';
import { useSession } from '@/features/auth/session-context';
import { usePermission } from '@/features/authorization/usePermission';
import { Button, Input, Modal } from '@/shared/ui';
import { lazy, Suspense } from 'react';
import { navigationLabels } from './Navbar';
import { WorkspaceLayout } from './WorkspaceLayout';
import styles from './layouts.module.css';

const Notifications = lazy(async () => ({
  default: (await import('@/features/notifications/Notifications'))
    .Notifications,
}));

const destinations = [
  '/',
  '/projects',
  '/tasks',
  '/chats',
  '/meetings',
  '/reports',
] as const;
export const workspaceItems = navigationLabels.map((label, index) => ({
  label,
  to: destinations[index],
}));
type Panel = 'navigation' | 'search' | 'notifications' | 'account';

const titles: Record<
  Panel,
  'navigation' | 'searchNavigation' | 'notifications' | 'account'
> = {
  navigation: 'navigation',
  search: 'searchNavigation',
  notifications: 'notifications',
  account: 'account',
};

export function AuthenticatedLayout() {
  const { t, locale } = useLocale();
  const { signOut, profile } = useSession();
  const canManageUsers = usePermission('manageUsers');
  const items = canManageUsers
    ? [
        ...workspaceItems,
        { label: 'userManagement' as const, to: '/admin/users' },
      ]
    : workspaceItems;
  const location = useLocation();
  const [panel, setPanel] = useState<Panel>();
  const [search, setSearch] = useState('');
  const active =
    items.find(
      (item) =>
        item.to === location.pathname ||
        (item.to !== '/' && location.pathname.startsWith(item.to + '/')),
    )?.label ??
    (import.meta.env.DEV && location.pathname === '/__dashboard'
      ? 'Dashboard'
      : undefined);
  const links =
    panel === 'search'
      ? items.filter((item) =>
          t(item.label)
            .toLocaleLowerCase(locale)
            .includes(search.trim().toLocaleLowerCase(locale)),
        )
      : items;

  function open(next: Panel) {
    if (next === 'search') setSearch('');
    setPanel(next);
  }

  return (
    <WorkspaceLayout
      navbar={{
        brandTo: '/',
        active,
        items,
        onSearch: () => open('search'),
        onNotifications: () => open('notifications'),
        onNavigation: () => open('navigation'),
        identity: profile && {
          name: profile.user.name,
          avatarSrc: avatarSource(profile.user.avatar_url),
        },
        onAccount: () => open('account'),
      }}
    >
      <Outlet />
      <Modal
        open={!!panel}
        placement={panel === 'navigation' ? 'start' : 'center'}
        title={t(panel ? titles[panel] : 'workspace')}
        onClose={() => setPanel(undefined)}
      >
        {panel === 'search' && (
          <Input
            label={t('findPage')}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            autoComplete="off"
          />
        )}
        {(panel === 'search' || panel === 'navigation') && (
          <aside className={styles.drawer} aria-label={t('sidebar')}>
            <nav
              aria-label={t(panel === 'search' ? 'matching' : 'workspacePages')}
            >
              {links.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active === item.label ? 'page' : undefined}
                  onClick={() => setPanel(undefined)}
                >
                  {t(item.label)}
                </Link>
              ))}
            </nav>
            {!links.length && <p role="status">{t('noMatch')}</p>}
          </aside>
        )}
        {panel === 'notifications' && (
          <Suspense fallback={<p role="status">{t('working')}</p>}>
            <Notifications />
          </Suspense>
        )}
        {panel === 'account' && (
          <Button
            variant="outline"
            onClick={() => {
              setPanel(undefined);
              void signOut();
            }}
          >
            {t('signOut')}
          </Button>
        )}
      </Modal>
    </WorkspaceLayout>
  );
}
