/**
 * Xodim qoidalari — sof funksiyalar. Forma (Zod) ham, mock server ham shularni ishlatadi:
 * forma o'tkazgan ma'lumotni server rad etmasin va aksincha.
 */
import type { Role } from '@/Api/auth/types'
import type { DeadlineInfo } from '@/Api/applications/deadlineRules'
import { addWorkDays, workDaysBetween, type HolidayChecker } from '@/Lib/workdays'

import type { EmployeeFields, EmployeeStatus } from './types'

/** Tashkilot admini beradigan yagona rol — ariza tayyorlash va yuborish (rahbar qarori) */
export const NEW_EMPLOYEE_ROLE: Role = 'ORG_EMPLOYEE'

/** Markaz xodim arizasini ko'rib chiqish muddati — Nizomning 21-bandi */
export const APPROVAL_WORKDAYS = 2

export function approvalDeadline(submittedAt: string, isHoliday?: HolidayChecker): Date {
  return addWorkDays(new Date(submittedAt), APPROVAL_WORKDAYS, isHoliday)
}

/** Faqat kutayotgan xodim uchun: qolgan ish kunlari (manfiy — Markaz kechikdi) */
export function employeeDeadline(
  e: { status: EmployeeStatus; submittedAt: string | null },
  today = new Date(),
): DeadlineInfo | null {
  if (e.status !== 'PENDING' || !e.submittedAt) return null
  const due = approvalDeadline(e.submittedAt)
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const end = new Date(due.getFullYear(), due.getMonth(), due.getDate())
  return { due, daysLeft: workDaysBetween(start, end) }
}

/** Rad etilganini tuzatib qayta yuborish mumkin; kutayotganini ham (Markaz ko'rmasdan oldin xatoni tuzatish) */
export const isEmployeeEditable = (status: EmployeeStatus) => status === 'PENDING' || status === 'REJECTED'

export const canDecide = (status: EmployeeStatus) => status === 'PENDING'

export const USERNAME_RE = /^[a-z][a-z0-9._-]{2,31}$/

/** "+998 90 123-45-67", "90 1234567", "998901234567" → "+998901234567"; noto'g'ri bo'lsa null */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, '')
  const local = digits.length === 12 && digits.startsWith('998') ? digits.slice(3) : digits
  return /^\d{9}$/.test(local) ? `+998${local}` : null
}

export const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)

/** Kamida 8 belgi, harf va raqam */
export const isStrongPassword = (password: string) =>
  password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password)

export type EmployeeFieldError =
  'REQUIRED' | 'TOO_LONG' | 'INVALID_PHONE' | 'INVALID_EMAIL' | 'INVALID_USERNAME' | 'WEAK_PASSWORD'

/** Maydon → xato kodi. Bo'sh obyekt — hammasi to'g'ri */
export function validateEmployee(
  input: Partial<EmployeeFields> & { password?: string },
  { passwordRequired }: { passwordRequired: boolean },
): Partial<Record<keyof EmployeeFields | 'password', EmployeeFieldError>> {
  const errors: Partial<Record<keyof EmployeeFields | 'password', EmployeeFieldError>> = {}
  const text = (v: string | undefined) => (v ?? '').trim()

  for (const f of ['fullName', 'position'] as const) {
    if (!text(input[f])) errors[f] = 'REQUIRED'
    else if (text(input[f]).length > 150) errors[f] = 'TOO_LONG'
  }
  if (!text(input.phone)) errors.phone = 'REQUIRED'
  else if (!normalizePhone(text(input.phone))) errors.phone = 'INVALID_PHONE'
  if (!text(input.email)) errors.email = 'REQUIRED'
  else if (!isValidEmail(text(input.email))) errors.email = 'INVALID_EMAIL'
  if (!text(input.username)) errors.username = 'REQUIRED'
  else if (!USERNAME_RE.test(text(input.username))) errors.username = 'INVALID_USERNAME'
  if (input.password) {
    if (!isStrongPassword(input.password)) errors.password = 'WEAK_PASSWORD'
  } else if (passwordRequired) errors.password = 'REQUIRED'
  return errors
}

/** Vakolat hujjati: buyruq skani yoki PDF. Cheklov — taxmin, normativda ko'rsatilmagan */
export const EMPLOYEE_DOCUMENT_RULE = { extensions: ['pdf', 'jpg', 'jpeg', 'png'], maxMb: 10 }

export type EmployeeDocumentError = 'FILE_TYPE_NOT_ALLOWED' | 'FILE_TOO_LARGE' | 'FILE_EMPTY'

export function validateEmployeeDocument(file: { name: string; size: number }): EmployeeDocumentError | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!EMPLOYEE_DOCUMENT_RULE.extensions.includes(ext)) return 'FILE_TYPE_NOT_ALLOWED'
  if (file.size === 0) return 'FILE_EMPTY'
  if (file.size > EMPLOYEE_DOCUMENT_RULE.maxMb * 1024 * 1024) return 'FILE_TOO_LARGE'
  return null
}
