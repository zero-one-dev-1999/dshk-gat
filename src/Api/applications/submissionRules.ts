/**
 * Arizani yuborishdan oldingi tekshiruv va fayl cheklovlari. Interfeys (4-qadam) ham, mock server ham
 * shu funksiyalarni ishlatadi — "yuborish" tugmasi faol bo'lsa, server ham qabul qiladi.
 */
import { addWorkDays, type HolidayChecker } from '@/Lib/workdays'

import type { Application, FileKind } from './types'
import { FILE_KINDS } from './types'

export type MissingItem =
  'DOCUMENT_NAME' | 'DOCUMENT_TYPE' | 'SOATO' | 'APPROVED_AT' | 'DECISION_NUMBER' | `FILE_${FileKind}` | 'BOUNDARY'

type Checkable = Pick<
  Application,
  'documentName' | 'documentTypeCode' | 'soatoCode' | 'approvedAt' | 'decisionNumber' | 'files' | 'boundary'
>

export function missingForSubmit(app: Checkable): MissingItem[] {
  const missing: MissingItem[] = []
  if (!app.documentName.trim()) missing.push('DOCUMENT_NAME')
  if (!app.documentTypeCode) missing.push('DOCUMENT_TYPE')
  if (!app.soatoCode) missing.push('SOATO')
  if (!app.approvedAt) missing.push('APPROVED_AT')
  if (!app.decisionNumber.trim()) missing.push('DECISION_NUMBER')
  for (const kind of FILE_KINDS) {
    if (!app.files.some((f) => f.kind === kind)) missing.push(`FILE_${kind}`)
  }
  if (!app.boundary?.coordinates.length) missing.push('BOUNDARY')
  return missing
}

/** Nizom: tashkilot hujjat tasdiqlangandan keyin 10 ish kuni ichida yuboradi */
export const SUBMISSION_DEADLINE_WORKDAYS = 10

export function submissionDeadline(approvedAt: string, isHoliday?: HolidayChecker): Date | null {
  if (!approvedAt) return null
  const [y, m, d] = approvedAt.split('-').map(Number)
  return addWorkDays(new Date(y, m - 1, d), SUBMISSION_DEADLINE_WORKDAYS, isHoliday)
}

/** Tasdiqlangan sana kelajakda bo'lmaydi (bugun mumkin) */
export function isFutureDate(isoDate: string, today = new Date()): boolean {
  const [y, m, d] = isoDate.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return date > start
}

/**
 * Fayl cheklovlari — TAXMIN (Talablarda format ko'rsatilmagan). Chizma rastr yoki PDF,
 * matnli hujjatlar PDF. Backend kelganda shu yerda tuzatiladi.
 */
export const FILE_RULES: Record<FileKind, { extensions: string[]; maxMb: number }> = {
  MAIN_DRAWING: { extensions: ['pdf', 'jpg', 'jpeg', 'png', 'tif', 'tiff'], maxMb: 100 },
  EXPLANATORY_NOTE: { extensions: ['pdf', 'doc', 'docx'], maxMb: 50 },
  APPROVAL_DOCUMENT: { extensions: ['pdf', 'jpg', 'jpeg', 'png'], maxMb: 20 },
}

export type FileError = 'FILE_TYPE_NOT_ALLOWED' | 'FILE_TOO_LARGE' | 'FILE_EMPTY'

export function validateFile(kind: FileKind, file: { name: string; size: number }): FileError | null {
  const rule = FILE_RULES[kind]
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!rule.extensions.includes(ext)) return 'FILE_TYPE_NOT_ALLOWED'
  if (file.size === 0) return 'FILE_EMPTY'
  if (file.size > rule.maxMb * 1024 * 1024) return 'FILE_TOO_LARGE'
  return null
}

export const acceptAttr = (kind: FileKind) => FILE_RULES[kind].extensions.map((e) => `.${e}`).join(',')
