import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useLocale } from '@/shared/locale';
import { avatarSource } from '@/features/auth/profile';
import { useSession } from '@/features/auth/session-context';
import { usePermission } from '@/features/authorization/usePermission';
import { useNotifications } from '@/features/notifications/api';
import { AssistantDraftProvider } from '@/features/assistant/draft';
import { Button, Modal } from '@/shared/ui';
import { lazy, Suspense } from 'react';
import { navigationLabels } from './Navbar';
import { WorkspaceLayout } from './WorkspaceLayout';
import styles from './layouts.module.css';

const GlobalSearch = lazy(async () => ({
  default: (await import('@/features/search/GlobalSearch')).GlobalSearch,
}));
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
  'navigation' | 'search' | 'notifications' | 'account'
> = {
  navigation: 'navigation',
  search: 'search',
  notifications: 'notifications',
  account: 'account',
};

export function AuthenticatedLayout() {
  const { t } = useLocale();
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
  const userId = profile?.user.id;
  const notifications = useNotifications(false, 1, userId !== undefined);
  const notificationCount =
    !notifications.isError && typeof notifications.data === 'object'
      ? notifications.data.meta.unread_count
      : undefined;
  const [history, setHistory] = useState<{
    userId: typeof userId;
    terms: string[];
  }>();
  const recent =
    userId !== undefined && history?.userId === userId ? history.terms : [];
  const active =
    items.find(
      (item) =>
        item.to === location.pathname ||
        (item.to !== '/' && location.pathname.startsWith(item.to + '/')),
    )?.label ??
    (import.meta.env.DEV && location.pathname === '/__dashboard'
      ? 'Dashboard'
      : undefined);

  function open(next: Panel) {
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
        notificationCount,
        onNavigation: () => open('navigation'),
        identity: profile && {
          name: profile.user.name,
          avatarSrc: avatarSource(profile.user.avatar_url),
          jobTitle:
            typeof profile.user.job_title === 'string'
              ? profile.user.job_title.trim()
              : undefined,
        },
        onAccount: () => open('account'),
      }}
    >
      <AssistantDraftProvider key={userId}>
        <Outlet />
      </AssistantDraftProvider>
      <Modal
        open={!!panel}
        compact={panel === 'search' || panel === 'notifications'}
        placement={
          panel === 'navigation'
            ? 'start'
            : panel === 'notifications'
              ? 'top-end'
              : 'center'
        }
        title={t(panel ? titles[panel] : 'workspace')}
        onClose={() => setPanel(undefined)}
      >
        {panel === 'search' && (
          <Suspense fallback={<p role="status">{t('working')}</p>}>
            <GlobalSearch
              key={userId}
              recent={recent}
              onRecent={(terms) => {
                if (userId !== undefined) setHistory({ userId, terms });
              }}
              onClose={() => setPanel(undefined)}
            />
          </Suspense>
        )}
        {panel === 'navigation' && (
          <aside className={styles.drawer} aria-label={t('sidebar')}>
            <nav aria-label={t('workspacePages')}>
              {items.map((item) => (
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
            {!items.length && <p role="status">{t('noMatch')}</p>}
          </aside>
        )}
        {panel === 'notifications' && (
          <Suspense fallback={<p role="status">{t('working')}</p>}>
            <Notifications onNavigate={() => setPanel(undefined)} />
          </Suspense>
        )}
        {panel === 'account' && (
          <>
            <Link to="/profile" onClick={() => setPanel(undefined)}>
              {t('profileTitle')}
            </Link>
            <Link to="/profile/settings" onClick={() => setPanel(undefined)}>
              {t('profileSettings')}
            </Link>
            <Button
              variant="outline"
              onClick={() => {
                setPanel(undefined);
                void signOut();
              }}
            >
              {t('signOut')}
            </Button>
          </>
        )}
      </Modal>
    </WorkspaceLayout>
  );
}
