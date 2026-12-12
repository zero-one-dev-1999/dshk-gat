/**
 * Yig'ma hisobot — sof funksiyalar. Ko'rsatkichlar ta'rifi bosh sahifadagi bilan bir xil (analyticsRules):
 * "kelib tushgan", "hisobga olingan", bosqich muddatlari bir joyda yozilgan, bu yerda faqat hisobot kesimlari.
 */
import {
  addMonths,
  addQuarters,
  addYears,
  endOfMonth,
  endOfQuarter,
  endOfYear,
  min,
  startOfMonth,
  startOfQuarter,
  startOfYear,
} from 'date-fns'

import {
  type AnalyticsApp,
  dayOf,
  flowEvents,
  periodKpis,
  STAGE_NORM_WORKDAYS,
  stageVisits,
  summarize,
  visitWorkDays,
} from '@/Api/analytics/analyticsRules'
import type { FlowCounts } from '@/Api/analytics/types'
import type { Application } from '@/Api/applications/types'

import type {
  ConsolidatedReport,
  ReportDocumentTypeRow,
  ReportOrganizationRow,
  ReportPeriodType,
  ReportRegionRow,
  ReportViolation,
} from './types'

// --- Davrlar ---------------------------------------------------------------------------------------------------

/** Tizim ishga tushgan yil boshi — undan oldingi davrlar uchun hisobot tuzilmaydi */
export const REPORTING_START = '2026-01-01'

const PERIOD_RE: Record<ReportPeriodType, RegExp> = {
  month: /^(\d{4})-(0[1-9]|1[0-2])$/,
  quarter: /^(\d{4})-Q([1-4])$/,
  year: /^(\d{4})$/,
}

const START = { month: startOfMonth, quarter: startOfQuarter, year: startOfYear }
const END = { month: endOfMonth, quarter: endOfQuarter, year: endOfYear }
const SHIFT = { month: addMonths, quarter: addQuarters, year: addYears }

export function periodTypeOf(key: string): ReportPeriodType | null {
  for (const type of Object.keys(PERIOD_RE) as ReportPeriodType[]) if (PERIOD_RE[type].test(key)) return type
  return null
}

/** Davr kaliti: 2026-11, 2026-Q4, 2026 */
export function periodKeyOf(type: ReportPeriodType, date: Date): string {
  const y = date.getFullYear()
  if (type === 'year') return String(y)
  if (type === 'quarter') return `${y}-Q${Math.floor(date.getMonth() / 3) + 1}`
  return `${y}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/** Davrning birinchi kuni (mahalliy) */
function periodStart(key: string): { type: ReportPeriodType; start: Date } | null {
  const type = periodTypeOf(key)
  if (!type) return null
  const m = PERIOD_RE[type].exec(key)!
  const year = Number(m[1])
  const month = type === 'month' ? Number(m[2]) - 1 : type === 'quarter' ? (Number(m[2]) - 1) * 3 : 0
  return { type, start: new Date(year, month, 1) }
}

export interface ReportRange {
  type: ReportPeriodType
  from: string
  to: string
  complete: boolean
  previousFrom: string
  previousTo: string
}

/**
 * Davr chegaralari. Tugamagan davr bugun bilan kesiladi, taqqoslash esa oldingi davrning xuddi shu uzunlikdagi
 * qismi bilan: 1–12 dekabr ↔ 1–12 noyabr. Aks holda yarim oy to'liq oy bilan solishtirilib, "pasayish" chiqadi.
 * Kelajakdagi yoki tizim ishga tushgunga qadar bo'lgan davr — null.
 */
export function reportRange(key: string, today: Date): ReportRange | null {
  const p = periodStart(key)
  if (!p) return null
  const { type, start } = p
  const end = END[type](start)
  if (dayOf(start) > dayOf(today) || dayOf(end) < REPORTING_START) return null

  const complete = dayOf(end) < dayOf(today)
  const to = complete ? end : today
  const prevStart = SHIFT[type](start, -1)
  // Sana bir davr orqaga suriladi (31-mart → 28-fevral); tugagan davr esa to'liq oldingi davr bilan
  const prevTo = complete ? END[type](prevStart) : min([SHIFT[type](to, -1), END[type](prevStart)])
  return {
    type,
    from: dayOf(start),
    to: dayOf(to),
    complete,
    previousFrom: dayOf(prevStart),
    previousTo: dayOf(prevTo),
  }
}

/** Tanlash ro'yxati: joriy davrdan tizim ishga tushgan yilgacha, yangisi birinchi */
export function reportPeriodKeys(type: ReportPeriodType, today: Date): string[] {
  const keys: string[] = []
  for (let d = START[type](today); dayOf(END[type](d)) >= REPORTING_START; d = SHIFT[type](d, -1))
    keys.push(periodKeyOf(type, d))
  return keys
}

/** Hisobot odatda tugagan davr uchun tuziladi; tugagani hali yo'q bo'lsa (masalan, birinchi yil) — joriy */
export function defaultReportPeriod(type: ReportPeriodType, today: Date): string {
  const keys = reportPeriodKeys(type, today)
  return keys.find((k) => reportRange(k, today)?.complete) ?? keys[0]
}

// --- Hisobot ---------------------------------------------------------------------------------------------------

export type ReportApp = AnalyticsApp & Pick<Application, 'id' | 'number' | 'documentId'>

export interface ReportOptions {
  period: string
  today: Date
  regionCodes: string[]
  documentTypeCodes: string[]
  /** Xodim arizalari (Nizom 21-band) — bosqichlar jadvali uchun */
  employees?: { submittedAt: string | null; decidedAt: string | null; status: string }[]
}

const inRange = (day: string, from: string, to: string) => day >= from && day <= to
const emptyFlow = (): FlowCounts => ({ received: 0, registered: 0, returned: 0, published: 0 })

/** Muddat buzilishi: davrda kech yakunlangan bosqich yoki (davr hali davom etayotgan bo'lsa) hozir kechikayotgani */
function violationsOf(app: ReportApp, range: ReportRange, today: Date): ReportViolation[] {
  return stageVisits(app).flatMap((v) => {
    const days = visitWorkDays(v, today)
    const normDays = STAGE_NORM_WORKDAYS[v.stage]
    const counted = v.end ? inRange(dayOf(v.end), range.from, range.to) : !range.complete
    if (!counted || days <= normDays) return []
    return [
      {
        applicationId: app.id,
        number: app.number,
        documentId: app.documentId,
        organizationName: app.organization.name,
        stage: v.stage,
        startedAt: v.start.toISOString(),
        finishedAt: v.end?.toISOString() ?? null,
        days,
        normDays,
      },
    ]
  })
}

/** Reyestrga birinchi joylangan kun (keyingi o'zgartirishlar yangi hujjat emas) */
const publishedDay = (app: ReportApp) => {
  const h = app.history.find((x) => x.action === 'PUBLISH')
  return h ? dayOf(h.at) : null
}

export function consolidatedReport(apps: ReportApp[], o: ReportOptions): ConsolidatedReport | null {
  const range = reportRange(o.period, o.today)
  if (!range) return null
  const { from, to } = range

  const base = summarize(apps, {
    from,
    to,
    today: o.today,
    regionCodes: o.regionCodes,
    documentTypeCodes: o.documentTypeCodes,
    employees: o.employees,
    includeOrganizations: false,
  })

  const regions = new Map<string, ReportRegionRow>(
    o.regionCodes.map((code) => [code, { code, ...emptyFlow(), violations: 0, registryTotal: 0 }]),
  )
  const types = new Map<string, ReportDocumentTypeRow>(
    o.documentTypeCodes.map((code) => [code, { code, registered: 0, published: 0, registryTotal: 0 }]),
  )
  const orgs = new Map<string, ReportOrganizationRow>()
  const violations: ReportViolation[] = []
  let registryTotal = 0

  for (const a of apps) {
    const region = regions.get(a.soatoCode.slice(0, 4))
    const type = types.get(a.documentTypeCode)
    const events = flowEvents(a).filter((e) => inRange(e.day, from, to))

    let org = orgs.get(a.organization.id)
    if (!org && events.length) {
      org = { id: a.organization.id, name: a.organization.name, ...emptyFlow(), lateSubmissions: 0 }
      orgs.set(org.id, org)
    }
    for (const e of events) {
      if (region) region[e.kind]++
      if (type && (e.kind === 'registered' || e.kind === 'published')) type[e.kind]++
      org![e.kind]++
    }

    const own = violationsOf(a, range, o.today)
    violations.push(...own)
    if (region) region.violations += own.length
    const late = own.filter((v) => v.stage === 'SUBMISSION' && v.finishedAt).length
    if (late) {
      // Kech yuborish yuborilgan kuni hisoblanadi — o'sha kun davrda, demak "kelib tushgan" voqea ham bor
      org!.lateSubmissions += late
    }

    const published = publishedDay(a)
    if (published && published <= to) {
      registryTotal++
      if (region) region.registryTotal++
      if (type) type.registryTotal++
    }
  }

  return {
    period: o.period,
    ...range,
    generatedAt: o.today.toISOString(),
    current: base.current,
    previous: periodKpis(apps, apps.flatMap(stageVisits), range.previousFrom, range.previousTo, o.today),
    registryTotal,
    regions: [...regions.values()].sort(
      (a, b) => b.received - a.received || b.registryTotal - a.registryTotal || a.code.localeCompare(b.code),
    ),
    documentTypes: [...types.values()],
    stages: base.stages,
    returnReasons: base.returnReasons,
    organizations: [...orgs.values()].sort((a, b) => b.received - a.received || a.name.localeCompare(b.name)),
    // Eng ko'p oshirib yuborilgani tepada
    violations: violations.sort(
      (a, b) => b.days - b.normDays - (a.days - a.normDays) || a.number.localeCompare(b.number),
    ),
  }
}

/** Jadval oxiridagi "Jami" qatori uchun */
export function sumBy<T>(rows: T[], pick: (row: T) => number): number {
  return rows.reduce((s, r) => s + pick(r), 0)
}
