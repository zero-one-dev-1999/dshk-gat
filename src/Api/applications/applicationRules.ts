/**
 * Ariza holat mashinasi — sof funksiyalar. Interfeys faqat shu yerdagi ruxsat etilgan amallar uchun
 * tugma ko'rsatadi; yakuniy tekshiruv serverda (mock'da ham shu funksiyalar ishlatiladi).
 */
import { can } from '@/Api/auth/accessRules'
import type { Access, Permission } from '@/Api/auth/types'
import { addWorkDays, type HolidayChecker } from '@/Lib/workdays'

import type { ApplicationAction, ApplicationStatus } from './types'

interface Transition {
  from: ApplicationStatus[]
  to: ApplicationStatus
  permission: Permission
  /** Qaytarishda sabab majburiy — tashkilot nimani tuzatishni bilishi kerak */
  commentRequired: boolean
  /** Nizomning 29-bandi bo'yicha sabab turlari (RETURN_REASONS) tanlanishi shart */
  reasonsRequired?: boolean
}

const TRANSITIONS: Record<ApplicationAction, Transition> = {
  SUBMIT: { from: ['DRAFT', 'RETURNED'], to: 'SUBMITTED', permission: 'APPLICATION_SUBMIT', commentRequired: false },
  ACCEPT: {
    from: ['SUBMITTED', 'GIS_RETURNED'],
    to: 'IN_GIS',
    permission: 'APPLICATION_REVIEW',
    commentRequired: false,
  },
  RETURN: {
    from: ['SUBMITTED', 'GIS_RETURNED'],
    to: 'RETURNED',
    permission: 'APPLICATION_REVIEW',
    commentRequired: true,
    reasonsRequired: true,
  },
  GIS_APPROVE: { from: ['IN_GIS'], to: 'APPROVED', permission: 'SPATIAL_REVIEW', commentRequired: false },
  GIS_RETURN: { from: ['IN_GIS'], to: 'GIS_RETURNED', permission: 'SPATIAL_REVIEW', commentRequired: true },
  PUBLISH: { from: ['APPROVED'], to: 'PUBLISHED', permission: 'APPLICATION_PUBLISH', commentRequired: false },
}

export function nextStatus(status: ApplicationStatus, action: ApplicationAction): ApplicationStatus | null {
  const t = TRANSITIONS[action]
  return t.from.includes(status) ? t.to : null
}

export function isCommentRequired(action: ApplicationAction): boolean {
  return TRANSITIONS[action].commentRequired
}

export function isReasonRequired(action: ApplicationAction): boolean {
  return TRANSITIONS[action].reasonsRequired === true
}

export function canPerform(status: ApplicationStatus, action: ApplicationAction, access: Access | undefined): boolean {
  return nextStatus(status, action) !== null && can(access, TRANSITIONS[action].permission)
}

export function availableActions(status: ApplicationStatus, access: Access | undefined): ApplicationAction[] {
  return (Object.keys(TRANSITIONS) as ApplicationAction[]).filter((a) => canPerform(status, a, access))
}

/** Faqat qoralama va qaytarilgan arizani tashkilot tahrirlay oladi */
export function isEditable(status: ApplicationStatus): boolean {
  return status === 'DRAFT' || status === 'RETURNED'
}

/** Ariza hozir kimning navbatida — ro'yxatlarda "kimda turibdi" ustuni uchun */
export function currentHolder(status: ApplicationStatus): 'ORGANIZATION' | 'CENTER' | 'GIS' | null {
  switch (status) {
    case 'DRAFT':
    case 'RETURNED':
      return 'ORGANIZATION'
    case 'SUBMITTED':
    case 'GIS_RETURNED':
    case 'APPROVED':
      return 'CENTER'
    case 'IN_GIS':
      return 'GIS'
    case 'PUBLISHED':
    case 'BLOCKED':
      return null
  }
}

/**
 * Tashkilot bloklanganda qaysi arizalar to'xtatiladi: jarayondagilari. Qoralama — tashkilotning ichki ishi
 * (Markaz uni ko'rmaydi, tashkilot esa baribir kira olmaydi), yuklangan — yakunlangan.
 */
export const isBlockable = (status: ApplicationStatus) =>
  status !== 'DRAFT' && status !== 'PUBLISHED' && status !== 'BLOCKED'

/**
 * Bosqich muddatlari (ish kunlarida), Nizom asosida:
 * Markaz ko'rib chiqishi — 3, fazoviy ma'lumot kiritish — 5, Markaz tasdig'i (yuklash) — 1.
 */
export const STAGE_DEADLINE_WORKDAYS: Partial<Record<ApplicationStatus, number>> = {
  SUBMITTED: 3,
  GIS_RETURNED: 3,
  IN_GIS: 5,
  APPROVED: 1,
}

export function stageDeadline(status: ApplicationStatus, enteredAt: Date, isHoliday?: HolidayChecker): Date | null {
  const days = STAGE_DEADLINE_WORKDAYS[status]
  return days === undefined ? null : addWorkDays(enteredAt, days, isHoliday)
}

/**
 * Kim qaysi arizani ko'radi: tashkilot — faqat o'zinikini (qoralamalar ham), Markaz va GIS — hammasini,
 * lekin boshqa tashkilotning qoralamasini emas (u hali yuborilmagan, ichki ish).
 */
export function canView(
  app: { status: ApplicationStatus; organizationId: string },
  viewerOrgId: string,
  access: Access | undefined,
): boolean {
  if (app.organizationId === viewerOrgId)
    return can(access, 'APPLICATION_READ_OWN') || can(access, 'APPLICATION_READ_ALL')
  return can(access, 'APPLICATION_READ_ALL') && app.status !== 'DRAFT'
}

/** Tahrirlash: faqat o'z tashkilotining qoralama/qaytarilgan arizasi */
export function canEdit(
  app: { status: ApplicationStatus; organizationId: string },
  viewerOrgId: string,
  access: Access | undefined,
): boolean {
  return app.organizationId === viewerOrgId && isEditable(app.status) && can(access, 'APPLICATION_CREATE')
}
