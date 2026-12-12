import type { Application, ApplicationStatus, HistoryEntry, ReturnReason } from '@/Api/applications/types'

import {
  bucketStarts,
  change,
  granularityFor,
  isValidRange,
  periodRange,
  previousRange,
  stageVisits,
  summarize,
} from './analyticsRules'

type Step = [HistoryEntry['action'], ApplicationStatus, string, ReturnReason[]?]

function app(id: string, approvedAt: string, steps: Step[], soatoCode = '1726280', type = 'БР') {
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
    history,
    approvedAt,
    status: history[history.length - 1].toStatus,
    soatoCode,
    documentTypeCode: type,
    organization: { id: `org-${id}`, name: `Org ${id}`, type: 'PROJECT_ORG' as const },
  } satisfies Partial<Application>
}

const TODAY = new Date(2026, 11, 11, 12) // juma

// Kechikib yuborilgan (12 ish kuni > 10), bir marta qaytarilgan, ikkinchi ko'rib chiqish kechikkan (4 > 3)
const A = app('a', '2026-11-10', [
  ['CREATE', 'DRAFT', '2026-11-12'],
  ['SUBMIT', 'SUBMITTED', '2026-11-26'],
  ['RETURN', 'RETURNED', '2026-11-28', ['MISMATCH', 'INCOMPLETE']],
  ['SUBMIT', 'SUBMITTED', '2026-12-01'],
  ['ACCEPT', 'IN_GIS', '2026-12-07'],
  ['GIS_APPROVE', 'APPROVED', '2026-12-09'],
  ['PUBLISH', 'PUBLISHED', '2026-12-10'],
])
// Markaz navbatida 6 ish kunidan beri turibdi — hozir kechikayotgan
const B = app(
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
const C = app('c', '2026-11-28', [
  ['CREATE', 'DRAFT', '2026-11-30'],
  ['SUBMIT', 'SUBMITTED', '2026-12-01'],
  ['BLOCK', 'BLOCKED', '2026-12-05'],
])

const OPTS = {
  today: TODAY,
  regionCodes: ['1706', '1726', '1735'],
  documentTypeCodes: ['БР', 'МР', 'ТРЛ'],
  includeOrganizations: false,
}

describe('davrlar', () => {
  it('joriy oy, chorak va yil — boshidan bugungacha', () => {
    expect(periodRange('month', TODAY)).toEqual({ from: '2026-12-01', to: '2026-12-11' })
    expect(periodRange('quarter', TODAY)).toEqual({ from: '2026-10-01', to: '2026-12-11' })
    expect(periodRange('year', TODAY)).toEqual({ from: '2026-01-01', to: '2026-12-11' })
  })

  it('oldingi davr — teng uzunlikda, darhol oldin', () => {
    expect(previousRange('2026-12-01', '2026-12-11')).toEqual({ from: '2026-11-20', to: '2026-11-30' })
  })

  it('qisqa davr haftalab (dushanbadan), uzuni oylab', () => {
    expect(granularityFor('2026-10-01', '2026-12-11')).toBe('week')
    expect(bucketStarts('2026-12-01', '2026-12-11', 'week')).toEqual(['2026-11-30', '2026-12-07'])
    expect(granularityFor('2026-01-01', '2026-12-11')).toBe('month')
    expect(bucketStarts('2026-01-01', '2026-12-11', 'month')).toHaveLength(12)
  })

  it("noto'g'ri yoki juda uzun davr rad etiladi", () => {
    expect(isValidRange('2026-12-01', '2026-12-11')).toBe(true)
    expect(isValidRange('2026-12-11', '2026-12-01')).toBe(false)
    expect(isValidRange('2026-02-30', '2026-03-01')).toBe(false)
    expect(isValidRange('2023-01-01', '2026-01-01')).toBe(false)
    expect(isValidRange(undefined, '2026-01-01')).toBe(false)
  })
})

describe('bosqichlar', () => {
  it('tarixdan Nizom bosqichlari ajratiladi; bloklanib to`xtagani tashlanadi', () => {
    expect(stageVisits(A).map((v) => v.stage)).toEqual([
      'SUBMISSION',
      'CENTER_REVIEW',
      'CENTER_REVIEW',
      'SPATIAL_REVIEW',
      'PUBLICATION',
    ])
    expect(stageVisits(C).map((v) => v.stage)).toEqual(['SUBMISSION'])
  })
})

describe('summarize', () => {
  const s = summarize([A, B, C], { ...OPTS, from: '2026-12-01', to: '2026-12-11' })

  it('oqim: birinchi yuborish, birinchi qabul (ID), qaytarish va joylash davr ichida', () => {
    expect(s.current).toMatchObject({ received: 2, registered: 1, returned: 0, published: 1 })
    // 5 ta yakunlangan bosqichdan 4 tasi muddatida (A ning ikkinchi ko'rib chiqishi kechikkan)
    expect(s.current.onTimeRate).toBeCloseTo(0.8)
  })

  it('bosqichlar: muddatida, o`rtacha va hozir kechikayotganlar', () => {
    const cr = s.stages.find((x) => x.stage === 'CENTER_REVIEW')!
    expect(cr).toMatchObject({ normDays: 3, completed: 1, onTime: 0, avgDays: 4, overdueNow: 1 })
    expect(s.stages.find((x) => x.stage === 'SUBMISSION')).toMatchObject({ completed: 2, onTime: 2 })
    expect(s.stages.map((x) => x.stage)).not.toContain('EMPLOYEE_APPROVAL')
  })

  it('trend haftalab; kesimlar nol qiymatlari bilan', () => {
    expect(s.granularity).toBe('week')
    expect(s.trend.map((b) => [b.start, b.received, b.registered, b.published])).toEqual([
      ['2026-11-30', 2, 0, 0],
      ['2026-12-07', 0, 1, 1],
    ])
    expect(s.regions).toEqual([
      { code: '1706', received: 1, registered: 0 },
      { code: '1726', received: 1, registered: 1 },
      { code: '1735', received: 0, registered: 0 },
    ])
    expect(s.documentTypes).toEqual([
      { code: 'БР', registered: 1 },
      { code: 'МР', registered: 0 },
      { code: 'ТРЛ', registered: 0 },
    ])
    expect(s.organizations).toBeNull()
  })

  it("birinchi voqeagacha bo'sh oylar trendga kirmaydi", () => {
    const year = summarize([A, B, C], { ...OPTS, from: '2026-01-01', to: '2026-12-11' })
    expect(year.trend.map((b) => b.start)).toEqual(['2026-11-01', '2026-12-01'])
  })

  it('qaytarish sabablari va kech yuborgan tashkilotlar (Nizom 26, 29-bandlar)', () => {
    const wide = summarize([A, B, C], { ...OPTS, from: '2026-11-01', to: '2026-12-11', includeOrganizations: true })
    expect(wide.returnReasons).toEqual([
      { reason: 'INCOMPLETE', count: 1 },
      { reason: 'MISMATCH', count: 1 },
      { reason: 'NOT_COMPLIANT', count: 0 },
      { reason: 'NO_APPROVAL_DOCUMENT', count: 0 },
    ])
    expect(wide.organizations?.find((o) => o.id === 'org-a')).toMatchObject({
      received: 1,
      returned: 1,
      lateSubmissions: 1,
    })
  })

  it('xodim tasdig`i (Nizom 21-band, 2 ish kuni) faqat xodimlar berilganda', () => {
    const withEmployees = summarize([], {
      ...OPTS,
      from: '2026-12-01',
      to: '2026-12-11',
      employees: [
        { submittedAt: '2026-12-01T09:00:00Z', decidedAt: '2026-12-04T09:00:00Z', status: 'ACTIVE' },
        { submittedAt: '2026-12-08T09:00:00Z', decidedAt: null, status: 'PENDING' },
      ],
    })
    expect(withEmployees.stages.find((x) => x.stage === 'EMPLOYEE_APPROVAL')).toMatchObject({
      completed: 1,
      onTime: 0,
      overdueNow: 1,
    })
  })

  it("o'zgarish: oldingi davrda ma'lumot juda kam bo'lsa taqqoslanmaydi", () => {
    expect(change(10, 8)).toBeCloseTo(0.25)
    expect(change(3, 0)).toBeNull()
    expect(change(11, 1)).toBeNull()
  })
})
