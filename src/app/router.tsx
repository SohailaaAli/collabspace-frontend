import {
  createBrowserRouter,
  isRouteErrorResponse,
  Link,
  useRouteError,
} from 'react-router';
import { useLocale } from '@/shared/locale';
import { GuestOnly, RequireSession } from '@/features/auth/RouteGuards';
import { RequirePermission } from '@/features/authorization/Access';
import { Button } from '@/shared/ui';
import { loadStartupModule } from './startup-deadline';

function RouteLoading() {
  const { t } = useLocale();
  return <p role="status">{t('working')}</p>;
}

function RouteFailure() {
  const { t } = useLocale();
  const error = useRouteError();
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main>
      <h1>{t(missing ? 'routeNotFound' : 'routeLoadFailed')}</h1>
      {missing ? (
        <Link to="/">{t('backDashboard')}</Link>
      ) : (
        <Button onClick={() => window.location.reload()}>{t('retry')}</Button>
      )}
    </main>
  );
}

export const router = createBrowserRouter([
  ...(import.meta.env.DEV
    ? [
        {
          path: '/__ui',
          lazy: () =>
            loadStartupModule(async () => ({
              Component: (await import('@/dev/UiPreview')).default,
            })),
        },
      ]
    : []),
  {
    element: <GuestOnly />,
    errorElement: <RouteFailure />,
    HydrateFallback: RouteLoading,
    children: [
      {
        path: '/sign-in',
        lazy: () =>
          loadStartupModule(async () => ({
            Component: (await import('@/pages/SignInPage')).SignInPage,
          })),
      },
      {
        path: '/forgot-password',
        lazy: () =>
          loadStartupModule(async () => ({
            Component: (await import('@/features/auth/RecoveryForm'))
              .RecoveryForm,
          })),
      },
      {
        path: '/sign-up',
        lazy: () =>
          loadStartupModule(async () => ({
            Component: (await import('@/pages/SignUpPage')).SignUpPage,
          })),
      },
    ],
  },
  {
    element: <RequireSession />,
    errorElement: <RouteFailure />,
    HydrateFallback: RouteLoading,
    children: [
      {
        path: '/',
        lazy: () =>
          loadStartupModule(async () => ({
            Component: (await import('@/layouts/AuthenticatedLayout'))
              .AuthenticatedLayout,
          })),
        children: [
          {
            element: <RequirePermission permission="manageUsers" />,
            children: [
              {
                path: 'admin/users',
                lazy: () =>
                  loadStartupModule(async () => ({
                    Component: (await import('@/pages/UsersPage')).UsersPage,
                  })),
              },
            ],
          },
          {
            index: true,
            lazy: () =>
              loadStartupModule(async () => ({
                Component: (await import('@/pages/DashboardPage'))
                  .DashboardPage,
              })),
          },
          {
            path: 'projects',
            lazy: () =>
              loadStartupModule(async () => ({
                Component: (await import('@/pages/ProjectsPage')).ProjectsPage,
              })),
          },
          ...[
            'projects/:projectId',
            'projects/:projectId/tasks',
            'projects/:projectId/teams',
            'projects/:projectId/files',
          ].map((path) => ({
            path,
            lazy: () =>
              loadStartupModule(async () => ({
                Component: (await import('@/pages/ProjectDetailPage'))
                  .ProjectDetailPage,
              })),
          })),
          {
            path: 'tasks',
            lazy: () =>
              loadStartupModule(async () => ({
                Component: (await import('@/pages/TasksPage')).TasksPage,
              })),
          },
          {
            path: 'teams',
            lazy: () =>
              loadStartupModule(async () => ({
                Component: (await import('@/pages/TeamsPage')).TeamsPage,
              })),
          },
          ...[
            'profile',
            'profile/settings',
            'profile/tasks',
            'profile/files',
          ].map((path) => ({
            path,
            lazy: () =>
              loadStartupModule(async () => ({
                Component: (await import('@/features/profile/Profile')).Profile,
              })),
          })),
          ...['chats', 'chats/:projectId'].map((path) => ({
            path,
            lazy: () =>
              loadStartupModule(async () => ({
                Component: (await import('@/pages/ChatsPage')).ChatsPage,
              })),
          })),
          {
            path: 'meetings',
            lazy: () =>
              loadStartupModule(async () => ({
                Component: (await import('@/features/meetings/Meetings'))
                  .Meetings,
              })),
          },
          {
            path: 'reports',
            lazy: () =>
              loadStartupModule(async () => ({
                Component: (await import('@/features/reports/Reports')).Reports,
              })),
          },
          {
            path: 'ask-ai',
            lazy: () =>
              loadStartupModule(async () => ({
                Component: (await import('@/features/assistant/Assistant'))
                  .Assistant,
              })),
          },
          {
            path: 'files',
            lazy: () =>
              loadStartupModule(async () => ({
                Component: (await import('@/features/files/ProjectFiles'))
                  .ProjectFiles,
              })),
          },
          ...(import.meta.env.DEV
            ? [
                {
                  path: '__dashboard',
                  lazy: () =>
                    loadStartupModule(async () => ({
                      Component: (await import('@/dev/DashboardPreview'))
                        .default,
                    })),
                },
              ]
            : []),
        ],
      },
    ],
  },
]);
