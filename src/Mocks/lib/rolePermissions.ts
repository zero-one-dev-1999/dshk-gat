/**
 * Rol → ruxsatlar. Bu backend'ning ishi: frontend faqat /me/access javobidagi ruxsatlarga qaraydi,
 * rol nomlariga emas. Shuning uchun xarita mock tomonda turadi.
 */
import type { Permission, Role } from '@/Api/auth/types'

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  SYSTEM_ADMIN: ['REFERENCE_READ', 'APPLICATION_READ_ALL', 'ORGANIZATION_MANAGE', 'EMPLOYEE_APPROVE'],
  // REPORT_READ — yig'ma hisobotni Markaz tuzadi va Milliy qo'mitaga taqdim etadi (Nizom 10-band)
  CENTER_SPECIALIST: [
    'REFERENCE_READ',
    'APPLICATION_READ_ALL',
    'APPLICATION_REVIEW',
    'APPLICATION_PUBLISH',
    'REPORT_READ',
  ],
  GIS_SPECIALIST: ['REFERENCE_READ', 'APPLICATION_READ_ALL', 'SPATIAL_REVIEW', 'MODEL_3D_BUILD'],
  ORG_ADMIN: [
    'REFERENCE_READ',
    'APPLICATION_READ_OWN',
    'APPLICATION_CREATE',
    'APPLICATION_SUBMIT',
    'SPATIAL_UPLOAD',
    'EMPLOYEE_MANAGE',
  ],
  ORG_EMPLOYEE: [
    'REFERENCE_READ',
    'APPLICATION_READ_OWN',
    'APPLICATION_CREATE',
    'APPLICATION_SUBMIT',
    'SPATIAL_UPLOAD',
  ],
  LEADER: ['REFERENCE_READ', 'APPLICATION_READ_ALL', 'REPORT_READ'],
  OBSERVER: ['REFERENCE_READ', 'APPLICATION_READ_ALL'],
}

export function permissionsOf(roles: Role[]): Permission[] {
  return [...new Set(roles.flatMap((r) => ROLE_PERMISSIONS[r]))]
}
