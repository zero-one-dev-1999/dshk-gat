import type { Access, Permission, Role } from './types'

/**
 * Ruxsat bo'lmasa tugma/bo'lim ko'rsatilmaydi va so'rov yuborilmaydi.
 * Bu faqat interfeysni tozalash — yakuniy qarorni server qiladi.
 */
export function can(access: Access | undefined, permission: Permission | Permission[]): boolean {
  if (!access) return false
  const required = Array.isArray(permission) ? permission : [permission]
  return required.every((p) => access.permissions.includes(p))
}

export function canAny(access: Access | undefined, permissions: Permission[]): boolean {
  return !!access && permissions.some((p) => access.permissions.includes(p))
}

export function hasRole(access: Access | undefined, role: Role): boolean {
  return !!access?.roles.includes(role)
}
