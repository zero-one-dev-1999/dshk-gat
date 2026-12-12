import type { ComponentType, LazyExoticComponent } from 'react'

import type { Permission } from '@/Api/auth/types'

import {
  ApplicationDetailPage,
  ApplicationEditPage,
  ApplicationNewPage,
  ApplicationsPage,
  DashboardPage,
  EmployeesPage,
  NotificationsPage,
  OrganizationsPage,
  ReferencesPage,
  ReportsPage,
  ReviewPage,
  ReviewQueuePage,
} from './pageImports'
import { paths } from './paths'

export interface AppRoute {
  path: string
  page: LazyExoticComponent<ComponentType>
  /** Kamida bittasi bo'lsa kiradi; yo'q bo'lsa — har qanday tizimga kirgan foydalanuvchi */
  anyOf?: Permission[]
}

/** Tizimga kirgandan keyingi sahifalar (DashboardLayout ichida) */
export const MAIN_ROUTES: AppRoute[] = [
  { path: paths.dashboard, page: DashboardPage },
  { path: paths.applications, page: ApplicationsPage, anyOf: ['APPLICATION_READ_OWN', 'APPLICATION_READ_ALL'] },
  { path: paths.applicationNew, page: ApplicationNewPage, anyOf: ['APPLICATION_CREATE'] },
  {
    path: paths.applicationDetail,
    page: ApplicationDetailPage,
    anyOf: ['APPLICATION_READ_OWN', 'APPLICATION_READ_ALL'],
  },
  { path: paths.applicationEdit, page: ApplicationEditPage, anyOf: ['APPLICATION_CREATE'] },
  { path: paths.review, page: ReviewQueuePage, anyOf: ['APPLICATION_REVIEW', 'APPLICATION_PUBLISH'] },
  { path: paths.reviewDetail, page: ReviewPage, anyOf: ['APPLICATION_REVIEW', 'APPLICATION_PUBLISH'] },
  { path: paths.employees, page: EmployeesPage, anyOf: ['EMPLOYEE_MANAGE', 'EMPLOYEE_APPROVE'] },
  { path: paths.organizations, page: OrganizationsPage, anyOf: ['ORGANIZATION_MANAGE'] },
  { path: paths.reports, page: ReportsPage, anyOf: ['REPORT_READ'] },
  { path: paths.references, page: ReferencesPage, anyOf: ['REFERENCE_READ'] },
  { path: paths.notifications, page: NotificationsPage },
]
