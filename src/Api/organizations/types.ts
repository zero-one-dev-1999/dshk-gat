/**
 * Loyiha tashkilotlari (Nizomning 19–25-bandlari, rahbar qarori 2026-12-11):
 *   Markaz (tizim administratori) tashkilotni ro'yxatga oladi va unga bitta admin beradi;
 *   admin tashkilot xati asosida almashtiriladi; tashkilot bloklanishi mumkin — u holda xodimlari kira
 *   olmaydi va jarayondagi arizalari BLOCKED holatida to'xtab turadi.
 */
import type { OrganizationType } from '@/Api/auth/types'
import type { EmployeeFields, PersonRef } from '@/Api/employees/types'

export const ORGANIZATION_STATUSES = ['ACTIVE', 'BLOCKED'] as const
export type OrganizationStatus = (typeof ORGANIZATION_STATUSES)[number]

export interface OrganizationAdmin extends PersonRef {
  username: string
  position: string
  phone: string
  email: string
}

export interface Organization {
  id: string
  name: string
  type: OrganizationType
  /** STIR — 9 raqam */
  tin: string | null
  /** Ro'yxatdan o'tgan hududi (SOATO) */
  soatoCode: string | null
  address: string
  phone: string
  status: OrganizationStatus
  blockReason: string | null
  blockedAt: string | null
  blockedBy: PersonRef | null
  createdAt: string
  admin: OrganizationAdmin | null
  /** Faol xodimlar (admin bilan birga) */
  employeeCount: number
  applicationCount: number
}

export interface OrganizationFields {
  name: string
  tin: string
  soatoCode: string
  address: string
  phone: string
}

export type AdminInput = EmployeeFields & { password: string }

export interface OrganizationCreateInput extends OrganizationFields {
  admin: AdminInput
}

export interface OrganizationListParams {
  type?: OrganizationType
  status?: OrganizationStatus
  /** Viloyat yoki tuman SOATO kodi — ichidagi hududlar ham kiradi */
  soatoCode?: string
  /** Nomi yoki STIR */
  q?: string
}

/** Admin almashtirish — tashkilot xati asosida: yangi shaxs yoki tashkilotning faol xodimi */
export type AdminReplaceInput = { letter: File } & (
  { mode: 'EXISTING'; employeeId: string } | ({ mode: 'NEW' } & AdminInput)
)
