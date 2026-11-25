import { createBrowserRouter } from 'react-router';
import { GuestOnly, RequireSession } from '@/features/auth/RouteGuards';
import { RootLayout } from '@/layouts/RootLayout';
import { HomePage } from '@/pages/HomePage';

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
        element: <RootLayout />,
        children: [{ index: true, element: <HomePage /> }],
      },
    ],
  },
]);
