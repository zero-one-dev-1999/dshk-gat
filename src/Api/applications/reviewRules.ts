/**
 * Markazning ko'rib chiqish qoidalari — sof funksiyalar.
 *
 * Nizomning 27–29-bandlari: Markaz arizani 3 ish kunida tahlil qiladi; hammasi talabga mos bo'lsa
 * hujjatni hisobga oladi (ID beriladi), aks holda 29-banddagi sabablardan biri bilan qaytaradi.
 * Shuning uchun tekshiruv ro'yxati aynan shu sabablardan tuzilgan: har bir band — bitta qaytarish sababi.
 */
import { can } from '@/Api/auth/accessRules'
import type { Access, Permission } from '@/Api/auth/types'

import { missingForSubmit, type MissingItem } from './submissionRules'
import { RETURN_REASONS, type ApplicationStatus, type FileKind, type ReturnReason } from './types'

/** Markaz navbatlari va ularni ko'rish uchun kerak bo'lgan ruxsat */
export const CENTER_QUEUES: { status: ApplicationStatus; permission: Permission }[] = [
  { status: 'SUBMITTED', permission: 'APPLICATION_REVIEW' },
  { status: 'GIS_RETURNED', permission: 'APPLICATION_REVIEW' },
  { status: 'APPROVED', permission: 'APPLICATION_PUBLISH' },
]

export function centerQueuesFor(access: Access | undefined): ApplicationStatus[] {
  return CENTER_QUEUES.filter((q) => can(access, q.permission)).map((q) => q.status)
}

/** Har bir band uchun Markaz xodimining belgisi: mos yoki kamchilik bor */
export type CheckMark = 'ok' | 'issue'
export type ReviewChecks = Partial<Record<ReturnReason, CheckMark>>

export type ReviewDecision = 'ACCEPT' | 'RETURN' | null

/**
 * Qabul qilish — faqat barcha bandlar "mos" bo'lsa. Bitta "kamchilik" ham qaytarish uchun yetarli,
 * qolgan bandlarni belgilash shart emas. Aks holda qaror hali tayyor emas.
 */
export function reviewDecision(checks: ReviewChecks): ReviewDecision {
  if (RETURN_REASONS.some((r) => checks[r] === 'issue')) return 'RETURN'
  if (RETURN_REASONS.every((r) => checks[r] === 'ok')) return 'ACCEPT'
  return null
}

/** Kamchilik belgilangan bandlar — qaytarish dialogida sabab sifatida oldindan tanlanadi */
export function failedReasons(checks: ReviewChecks): ReturnReason[] {
  return RETURN_REASONS.filter((r) => checks[r] === 'issue')
}

/**
 * Tizim o'zi aniqlay oladigan narsa: maydon/fayl bor-yo'qligi. Mazmun (raqamlar mos keladimi,
 * talablarga javob beradimi) faqat inson tekshiradi — u bandlar uchun signal yo'q.
 * Signal faqat yordam: yakuniy belgini baribir xodim qo'yadi.
 */
export interface SystemSignal {
  status: CheckMark
  missing: MissingItem[]
}

export function systemSignals(
  app: Parameters<typeof missingForSubmit>[0],
): Partial<Record<ReturnReason, SystemSignal>> {
  const missing = missingForSubmit(app)
  const noApproval = missing.filter((m) => m === 'FILE_APPROVAL_DOCUMENT')
  return {
    INCOMPLETE: { status: missing.length ? 'issue' : 'ok', missing },
    NO_APPROVAL_DOCUMENT: { status: noApproval.length ? 'issue' : 'ok', missing: noApproval },
  }
}

/**
 * Har bir bandni tekshirish uchun nimaga qarash kerak: arizadagi qaysi maydonlar va qaysi fayl bilan
 * solishtiriladi. Xodim boshqa sahifaga o'tmasdan, band yonidagi dalil bilan qaror qilsin.
 */
export type EvidenceField = 'documentName' | 'approvedAt' | 'decisionNumber' | 'documentTypeCode' | 'soatoCode' | 'area'

export const CRITERION_EVIDENCE: Record<ReturnReason, { fields: EvidenceField[]; files: FileKind[] }> = {
  // To'liqlikni tizim signali ko'rsatadi
  INCOMPLETE: { fields: [], files: [] },
  MISMATCH: { fields: ['documentName', 'approvedAt', 'decisionNumber'], files: ['APPROVAL_DOCUMENT', 'MAIN_DRAWING'] },
  NOT_COMPLIANT: { fields: ['documentTypeCode', 'soatoCode', 'area'], files: ['MAIN_DRAWING', 'EXPLANATORY_NOTE'] },
  NO_APPROVAL_DOCUMENT: { fields: [], files: ['APPROVAL_DOCUMENT'] },
}
