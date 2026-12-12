/** Analitika va hisobot testlari uchun namunaviy arizalar: tarix qadamlaridan quriladi */
import type { Application, ApplicationStatus, HistoryEntry, ReturnReason } from '@/Api/applications/types'

export type Step = [HistoryEntry['action'], ApplicationStatus, string, ReturnReason[]?]

export function app(id: string, approvedAt: string, steps: Step[], soatoCode = '1726280', type = 'БР') {
  let from: ApplicationStatus | null = null
  const history = steps.map(([action, to, day, reasons], i) => {
    const h: HistoryEntry = {
      id: `${id}-${i}`,
      at: `${day}T07:00:00Z`,
      action,
      fromStatus: from,
      toStatus: to,
      by: { id: 'u', fullName: 'U', organizationName: 'O' },
      comment: null,
      ...(reasons ? { reasons } : {}),
    }
    from = to
    return h
  })
  return {
    id,
    number: `A-2026-${id}`,
    documentId: null,
    history,
    approvedAt,
    status: history[history.length - 1].toStatus,
    soatoCode,
    documentTypeCode: type,
    organization: { id: `org-${id}`, name: `Org ${id}`, type: 'PROJECT_ORG' as const },
  } satisfies Partial<Application>
}

export const TODAY = new Date(2026, 11, 11, 12) // juma

// Kechikib yuborilgan (12 ish kuni > 10), bir marta qaytarilgan, ikkinchi ko'rib chiqish kechikkan (4 > 3)
export const A = app('a', '2026-11-10', [
  ['CREATE', 'DRAFT', '2026-11-12'],
  ['SUBMIT', 'SUBMITTED', '2026-11-26'],
  ['RETURN', 'RETURNED', '2026-11-28', ['MISMATCH', 'INCOMPLETE']],
  ['SUBMIT', 'SUBMITTED', '2026-12-01'],
  ['ACCEPT', 'IN_GIS', '2026-12-07'],
  ['GIS_APPROVE', 'APPROVED', '2026-12-09'],
  ['PUBLISH', 'PUBLISHED', '2026-12-10'],
])
// Markaz navbatida 6 ish kunidan beri turibdi — hozir kechikayotgan
export const B = app(
  'b',
  '2026-12-01',
  [
    ['CREATE', 'DRAFT', '2026-12-02'],
    ['SUBMIT', 'SUBMITTED', '2026-12-03'],
  ],
  '1706401',
  'МР',
)
// Tashkiloti bloklangan — to'xtagan bosqich Markazning kechikishi hisoblanmaydi
export const C = app('c', '2026-11-28', [
  ['CREATE', 'DRAFT', '2026-11-30'],
  ['SUBMIT', 'SUBMITTED', '2026-12-01'],
  ['BLOCK', 'BLOCKED', '2026-12-05'],
])
