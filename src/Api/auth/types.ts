/**
 * Rollar TZ 4.1.3.2 va Nizom asosida. Ruxsatlar — backend shartnomasidagi nomlar
 * (hozircha MSW shartnomasi; haqiqiy Swagger kelganda shu nomlarga moslanadi).
 */
export const ROLES = [
  'SYSTEM_ADMIN', // Markaz — tizim administratori: tashkilotlar va ularning adminlari
  'CENTER_SPECIALIST', // Markaz — arizalarni ko'rib chiqadi, qabul qiladi/qaytaradi, bazaga yuklaydi
  'GIS_SPECIALIST', // Markaz (GIS bo'limi) — fazoviy ma'lumotlarni ko'rib chiqadi, 2D/3D shakllantiradi
  'ORG_ADMIN', // Loyiha tashkiloti — mas'ul xodim (admin): xodimlarni boshqaradi, ariza yuboradi
  'ORG_EMPLOYEE', // Loyiha tashkiloti — xodim: ariza tayyorlaydi va yuboradi
  'LEADER', // Rahbar yoki vakolatli boshqaruvchi (TZ 4.1.3.2, 7-rol): hisobotlar va tahliliy ma'lumotlar
  'OBSERVER', // Kuzatuvchi (TZ 4.1.3.2, 8-rol): faqat ko'rish, qidiruv va filtrlash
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
