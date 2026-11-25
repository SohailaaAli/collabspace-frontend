import { createBrowserRouter } from 'react-router';
import { GuestOnly, RequireSession } from '@/features/auth/RouteGuards';

export const router = createBrowserRouter([
  ...(import.meta.env.DEV
    ? [
        {
          path: '/__ui',
          lazy: async () => ({
            Component: (await import('@/dev/UiPreview')).default,
          }),
        },
      ]
    : []),
  {
    element: <GuestOnly />,
    children: [
      {
        path: '/sign-in',
        lazy: async () => ({
          Component: (await import('@/pages/SignInPage')).SignInPage,
        }),
      },
      {
        path: '/forgot-password',
        lazy: async () => ({
          Component: (await import('@/features/auth/RecoveryForm'))
            .RecoveryForm,
        }),
      },
      {
        path: '/sign-up',
        lazy: async () => ({
          Component: (await import('@/pages/SignUpPage')).SignUpPage,
        }),
      },
    ],
  },
  {
    element: <RequireSession />,
    children: [
      {
        path: '/',
        lazy: async () => ({
          Component: (await import('@/layouts/AuthenticatedLayout'))
            .AuthenticatedLayout,
        }),
        children: [
          {
            index: true,
            lazy: async () => ({
              Component: (await import('@/pages/DashboardPage')).DashboardPage,
            }),
          },
          ...[
            'projects',
            'tasks',
            'chats',
            'meetings',
            'reports',
            'files',
            'teams',
          ].map((path) => ({
            path,
            lazy: async () => ({
              Component: (await import('@/pages/WorkspaceDestinationPage'))
                .WorkspaceDestinationPage,
            }),
          })),
          ...(import.meta.env.DEV
            ? [
                {
                  path: '__dashboard',
                  lazy: async () => ({
                    Component: (await import('@/dev/DashboardPreview')).default,
                  }),
                },
              ]
            : []),
        ],
      },
    ],
  },
]);
