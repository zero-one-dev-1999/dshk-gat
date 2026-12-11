import { createBrowserRouter, type RouteObject } from 'react-router'

import Loadable from '@/Components/common/Loadable'
import RouteError from '@/Components/organisms/error-boundary/RouteError'
import AuthGuard from '@/Guards/AuthGuard'
import GuestGuard from '@/Guards/GuestGuard'
import PermissionGuard from '@/Guards/PermissionGuard'
import AuthLayout from '@/Layouts/AuthLayout'
import DashboardLayout from '@/Layouts/DashboardLayout'

import { MAIN_ROUTES } from './mainRoutes'
import { NotFoundPage, SignInPage } from './pageImports'
import { paths } from './paths'

export const appRoutes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    children: [
      {
        element: <GuestGuard />,
        children: [
          { element: <AuthLayout />, children: [{ path: paths.signIn, element: <Loadable page={SignInPage} /> }] },
        ],
      },
      {
        element: <AuthGuard />,
        children: [
          {
            element: <DashboardLayout />,
            children: MAIN_ROUTES.map(({ path, page, anyOf }) => ({
              path,
              element: (
                <PermissionGuard anyOf={anyOf}>
                  <Loadable page={page} />
                </PermissionGuard>
              ),
            })),
          },
        ],
      },
      { path: '*', element: <Loadable page={NotFoundPage} /> },
    ],
  },
]

export const router = createBrowserRouter(appRoutes)
