import { BookOpen, Building2, ClipboardCheck, FileText, LayoutDashboard, Users, type LucideIcon } from 'lucide-react'

import type { Permission } from '@/Api/auth/types'
import { paths } from '@/Routes/paths'

export interface SidebarItem {
  /** `nav.*` tarjima kaliti */
  key: string
  path: string
  icon: LucideIcon
  section: 'main' | 'admin'
  /** Marshrutdagi ruxsat bilan bir xil bo'lishi shart (routes.test tekshiradi) */
  anyOf?: Permission[]
  /** Yonida ish soni ko'rsatiladi: Markaz navbatidagi arizalar / tasdiq kutayotgan xodimlar */
  counter?: 'centerQueue' | 'employeeApprovals'
}

export const SIDEBAR_ITEMS: SidebarItem[] = [
  { key: 'dashboard', path: paths.dashboard, icon: LayoutDashboard, section: 'main' },
  {
    key: 'applications',
    path: paths.applications,
    icon: FileText,
    section: 'main',
    anyOf: ['APPLICATION_READ_OWN', 'APPLICATION_READ_ALL'],
  },
  {
    key: 'review',
    path: paths.review,
    icon: ClipboardCheck,
    section: 'main',
    anyOf: ['APPLICATION_REVIEW', 'APPLICATION_PUBLISH'],
    counter: 'centerQueue',
  },
  { key: 'references', path: paths.references, icon: BookOpen, section: 'main', anyOf: ['REFERENCE_READ'] },
  {
    key: 'employees',
    path: paths.employees,
    icon: Users,
    section: 'admin',
    anyOf: ['EMPLOYEE_MANAGE', 'EMPLOYEE_APPROVE'],
    counter: 'employeeApprovals',
  },
  {
    key: 'organizations',
    path: paths.organizations,
    icon: Building2,
    section: 'admin',
    anyOf: ['ORGANIZATION_MANAGE'],
  },
]
