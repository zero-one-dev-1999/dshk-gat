import {
  BookOpen,
  Building2,
  ClipboardCheck,
  FilePlus2,
  FileText,
  Layers3,
  UserCheck,
  Users,
  type LucideIcon,
} from 'lucide-react'

import type { Permission } from '@/Api/auth/types'
import { paths } from '@/Routes/paths'

export interface QuickAction {
  /** `dashboard.actions.*` tarjima kaliti */
  key: string
  path: string
  icon: LucideIcon
  permission: Permission
}

/** Rolga emas, ruxsatga qarab ko'rsatiladi — yangi rol qo'shilsa bu ro'yxat o'zgarmaydi */
export const QUICK_ACTIONS: QuickAction[] = [
  { key: 'newApplication', path: paths.applicationNew, icon: FilePlus2, permission: 'APPLICATION_CREATE' },
  { key: 'applications', path: paths.applications, icon: FileText, permission: 'APPLICATION_READ_OWN' },
  { key: 'review', path: paths.review, icon: ClipboardCheck, permission: 'APPLICATION_REVIEW' },
  { key: 'gis', path: paths.applications, icon: Layers3, permission: 'SPATIAL_REVIEW' },
  { key: 'organizations', path: paths.organizations, icon: Building2, permission: 'ORGANIZATION_MANAGE' },
  { key: 'employees', path: paths.employees, icon: Users, permission: 'EMPLOYEE_MANAGE' },
  { key: 'employeeApprovals', path: paths.employees, icon: UserCheck, permission: 'EMPLOYEE_APPROVE' },
  { key: 'references', path: paths.references, icon: BookOpen, permission: 'REFERENCE_READ' },
]
