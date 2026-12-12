/** Har bir sahifa alohida chunk — boshlang'ich yuklash faqat login va qobiqdan iborat */
import { lazy } from 'react'

export const SignInPage = lazy(() => import('@/Pages/SignIn'))
export const DashboardPage = lazy(() => import('@/Pages/Dashboard'))
export const ApplicationsPage = lazy(() => import('@/Pages/Applications'))
export const ApplicationNewPage = lazy(() => import('@/Pages/ApplicationNew'))
export const EmployeesPage = lazy(() => import('@/Pages/Employees'))
export const OrganizationsPage = lazy(() => import('@/Pages/Organizations'))
export const ReferencesPage = lazy(() => import('@/Pages/References'))
export const NotificationsPage = lazy(() => import('@/Pages/Notifications'))
export const NotFoundPage = lazy(() => import('@/Pages/NotFound'))
export const ApplicationDetailPage = lazy(() => import('@/Pages/ApplicationDetail'))
export const ApplicationEditPage = lazy(() => import('@/Pages/ApplicationEdit'))
export const ReviewQueuePage = lazy(() => import('@/Pages/ReviewQueue'))
export const ReviewPage = lazy(() => import('@/Pages/Review'))
export const ReportsPage = lazy(() => import('@/Pages/Reports'))
