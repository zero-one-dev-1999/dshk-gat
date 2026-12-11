/**
 * Xodimni ro'yxatdan o'tkazish (Nizomning 19–21-bandlari, TZ B1 ssenariysi; rahbar qarori 2026-12-11):
 *   Tashkilot admini xodimni yaratadi → Markazga tasdiqqa boradi (PENDING)
 *   Markaz tasdiqlaydi (ACTIVE — xodim tizimga kira oladi) yoki sababini ko'rsatib rad etadi (REJECTED)
 *   Rad etilganini admin tuzatib qayta yuboradi.
 * Xodimning roli bitta — ariza tayyorlash va yuborish (ORG_EMPLOYEE); faqat ko'rish uchun rol yo'q.
 */
import type { OrganizationRef, Role } from '@/Api/auth/types'

/** DEACTIVATED — tashkilot xati bilan admin almashtirilganda eski admin akkaunti o'chiriladi */
export const EMPLOYEE_STATUSES = ['PENDING', 'ACTIVE', 'REJECTED', 'DEACTIVATED'] as const
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number]

/** Xodimning vakolatini tasdiqlovchi hujjat (tayinlash buyrug'i) — Nizomning 20-bandi */
export interface EmployeeDocument {
  name: string
  size: number
  mimeType: string
  uploadedAt: string
}

export interface PersonRef {
  id: string
  fullName: string
}

export interface Employee {
  id: string
  username: string
  fullName: string
  position: string
  /** +998XXXXXXXXX */
  phone: string
  email: string
  organization: OrganizationRef
  roles: Role[]
  status: EmployeeStatus
  document: EmployeeDocument | null
  /** Markazga oxirgi marta yuborilgan vaqt — tasdiqlash muddati shundan hisoblanadi */
  submittedAt: string | null
  submittedBy: PersonRef | null
  decidedAt: string | null
  decidedBy: PersonRef | null
  /** Rad etish sababi */
  rejectReason: string | null
}

export interface EmployeeFields {
  fullName: string
  position: string
  phone: string
  email: string
  username: string
}

/** Yaratishda parol majburiy; qayta yuborishda bo'sh bo'lsa o'zgarmaydi */
export interface EmployeeInput extends EmployeeFields {
  password?: string
  document?: File
}

/** Tashkilot filtri faqat tasdiqlovchiga ma'noli: admin baribir faqat o'z tashkilotini ko'radi */
export interface EmployeeStatsParams {
  organizationId?: string
}

export interface EmployeeListParams extends EmployeeStatsParams {
  status?: EmployeeStatus
  q?: string
}

export interface EmployeeStats {
  byStatus: Record<EmployeeStatus, number>
}

export type EmployeeDecision = 'APPROVE' | 'REJECT'

export interface EmployeeDecisionInput {
  decision: EmployeeDecision
  /** Rad etishda majburiy */
  comment?: string
}
