/**
 * Rollar rahbar qarori (2026-12-12) bo'yicha: ikki qutb — Markaz va tizim ishtirokchisi (oldin "tashkilot").
 * Kod nomlari backend shartnomasi uchun o'zgarmadi; ORG_* — tizim ishtirokchisi rollari. Ruxsatlar — backend shartnomasidagi nomlar
 * (hozircha MSW shartnomasi; haqiqiy Swagger kelganda shu nomlarga moslanadi).
 */
export const ROLES = [
  'SYSTEM_ADMIN', // Markaz admini: tizim ishtirokchilari va ularning adminlari, xodimlarni tasdiqlash
  'CENTER_SPECIALIST', // Markaz — hujjatlar bilan ishlash mutaxassisi: ko'rib chiqadi, qabul qiladi/qaytaradi, yuklaydi
  'GIS_SPECIALIST', // Markaz — GIS mutaxassisi: fazoviy ma'lumotlarni ko'rib chiqadi, 2D/3D shakllantiradi
  'ORG_ADMIN', // Tizim ishtirokchisi administratori (mas'ul xodim): xodimlarni boshqaradi, ariza yuboradi
  'ORG_EMPLOYEE', // Tizim ishtirokchisi xodimi: ariza tayyorlaydi va yuboradi
  'LEADER', // Markaz rahbari: hisobotlar va tahliliy ma'lumotlar
] as const
export type Role = (typeof ROLES)[number]

export const PERMISSIONS = [
  'REFERENCE_READ',
  'APPLICATION_READ_OWN',
  'APPLICATION_CREATE',
  'APPLICATION_SUBMIT',
  'SPATIAL_UPLOAD',
  'APPLICATION_READ_ALL',
  'APPLICATION_REVIEW',
  'APPLICATION_PUBLISH',
  'SPATIAL_REVIEW',
  'MODEL_3D_BUILD',
  /** Tashkilot admini: o'z xodimlarini qo'shadi va Markazga tasdiqqa yuboradi */
  'EMPLOYEE_MANAGE',
  /** Markaz: xodim arizalarini tasdiqlaydi yoki rad etadi (Nizomning 21-bandi) */
  'EMPLOYEE_APPROVE',
  'ORGANIZATION_MANAGE',
  /** Tizim bo'yicha tahliliy ko'rsatkichlar: bosqichlar muddati, tashkilotlar kesimi (Nizom 10-band — monitoring) */
  'REPORT_READ',
] as const
export type Permission = (typeof PERMISSIONS)[number]

export type OrganizationType = 'CENTER' | 'PROJECT_ORG'

export interface OrganizationRef {
  id: string
  name: string
  type: OrganizationType
}

export interface LoginRequest {
  username: string
  password: string
}

export interface TokenPair {
  accessToken: string
  refreshToken: string
}

export interface Me {
  id: string
  username: string
  fullName: string
  position: string
  organization: OrganizationRef
}

export interface Access {
  roles: Role[]
  permissions: Permission[]
}
