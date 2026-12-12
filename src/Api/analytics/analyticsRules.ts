/**
 * Tahliliy ko'rsatkichlar — sof funksiyalar. Mock server shular bilan hisoblaydi; haqiqiy backend kelganda
 * hisob-kitob serverga o'tadi, lekin ta'riflar (nima "kechikkan", nima "hisobga olingan") shu yerda yozilgan.
 *
 * Sanalar mahalliy kun bo'yicha solishtiriladi: muddatlar ish kunida (Lib/workdays) va kun ichidagi soat ahamiyatsiz.
 */
import {
  addMonths,
  addWeeks,
  differenceInCalendarDays,
  format,
  startOfMonth,
  startOfQuarter,
  startOfWeek,
  startOfYear,
  subDays,
} from 'date-fns'

import { STAGE_DEADLINE_WORKDAYS } from '@/Api/applications/applicationRules'
import { SUBMISSION_DEADLINE_WORKDAYS } from '@/Api/applications/submissionRules'
import type { Application, ApplicationStatus, HistoryEntry } from '@/Api/applications/types'
import { RETURN_REASONS } from '@/Api/applications/types'
import { APPROVAL_WORKDAYS } from '@/Api/employees/employeeRules'
import { workDaysBetween } from '@/Lib/workdays'

import type {
  AnalyticsPeriod,
  AnalyticsStage,
  AnalyticsSummary,
  FlowCounts,
  OrganizationStats,
  PeriodKpis,
  StageStats,
  TrendBucket,
} from './types'

const DAY_FMT = 'yyyy-MM-dd'
export const dayOf = (d: Date | string) => format(typeof d === 'string' ? new Date(d) : d, DAY_FMT)
/** YYYY-MM-DD → mahalliy yarim tun (new Date('2026-12-01') UTC bo'lib qoladi) */
export function parseDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// --- Davrlar -------------------------------------------------------------------------------------------------

/** Kalendar davri boshidan bugungacha: joriy oy, chorak yoki yil */
export function periodRange(period: AnalyticsPeriod, today = new Date()): { from: string; to: string } {
  const start = { month: startOfMonth, quarter: startOfQuarter, year: startOfYear }[period](today)
  return { from: dayOf(start), to: dayOf(today) }
}

/** Taqqoslash uchun undan oldingi teng uzunlikdagi davr */
export function previousRange(from: string, to: string): { from: string; to: string } {
  const length = differenceInCalendarDays(parseDay(to), parseDay(from))
  const prevTo = subDays(parseDay(from), 1)
  return { from: dayOf(subDays(prevTo, length)), to: dayOf(prevTo) }
}

/** Qisqa davr haftalab, uzuni oylab — diagrammada 3 tadan 14 tagacha nuqta bo'lsin */
export const granularityFor = (from: string, to: string): 'week' | 'month' =>
  differenceInCalendarDays(parseDay(to), parseDay(from)) <= 92 ? 'week' : 'month'

export function bucketStarts(from: string, to: string, granularity: 'week' | 'month'): string[] {
  const end = parseDay(to)
  const starts: string[] = []
  let d = granularity === 'week' ? startOfWeek(parseDay(from), { weekStartsOn: 1 }) : startOfMonth(parseDay(from))
  while (d <= end) {
    starts.push(dayOf(d))
    d = granularity === 'week' ? addWeeks(d, 1) : addMonths(d, 1)
  }
  return starts
}

export function isValidRange(from: unknown, to: unknown): boolean {
  const re = /^\d{4}-\d{2}-\d{2}$/
  if (typeof from !== 'string' || typeof to !== 'string' || !re.test(from) || !re.test(to)) return false
  if (dayOf(parseDay(from)) !== from || dayOf(parseDay(to)) !== to) return false
  // Ikki yildan uzun davr — hisobot uchun ma'nosiz va serverga og'ir
  const days = differenceInCalendarDays(parseDay(to), parseDay(from))
  return days >= 0 && days <= 731
}

// --- Voqealar --------------------------------------------------------------------------------------------------

const inRange = (day: string, from: string, to: string) => day >= from && day <= to

const firstOf = (app: Pick<Application, 'history'>, action: HistoryEntry['action']) =>
  app.history.find((h) => h.action === action)

/** Ariza oqimidagi voqealar sanasi: birinchi yuborish, birinchi qabul (ID), har bir qaytarish va joylash */
export function flowEvents(app: Pick<Application, 'history'>): { kind: keyof FlowCounts; day: string }[] {
  const events: { kind: keyof FlowCounts; day: string }[] = []
  const submit = firstOf(app, 'SUBMIT')
  const accept = firstOf(app, 'ACCEPT')
  if (submit) events.push({ kind: 'received', day: dayOf(submit.at) })
  if (accept) events.push({ kind: 'registered', day: dayOf(accept.at) })
  for (const h of app.history) {
    if (h.action === 'RETURN') events.push({ kind: 'returned', day: dayOf(h.at) })
    if (h.action === 'PUBLISH') events.push({ kind: 'published', day: dayOf(h.at) })
  }
  return events
}

const emptyFlow = (): FlowCounts => ({ received: 0, registered: 0, returned: 0, published: 0 })

// --- Bosqichlar ------------------------------------------------------------------------------------------------

/** Ariza holati → Nizomdagi bosqich (muddati applicationRules'dagi STAGE_DEADLINE_WORKDAYS bilan bir xil) */
const STAGE_OF: Partial<Record<ApplicationStatus, AnalyticsStage>> = {
  SUBMITTED: 'CENTER_REVIEW',
  GIS_RETURNED: 'CENTER_REVIEW',
  IN_GIS: 'SPATIAL_REVIEW',
  APPROVED: 'PUBLICATION',
}

export const STAGE_NORM_WORKDAYS: Record<AnalyticsStage, number> = {
  SUBMISSION: SUBMISSION_DEADLINE_WORKDAYS,
  CENTER_REVIEW: STAGE_DEADLINE_WORKDAYS.SUBMITTED!,
  SPATIAL_REVIEW: STAGE_DEADLINE_WORKDAYS.IN_GIS!,
  PUBLICATION: STAGE_DEADLINE_WORKDAYS.APPROVED!,
  EMPLOYEE_APPROVAL: APPROVAL_WORKDAYS,
}

/** Bosqichda bo'lish: boshlangan va (yakunlangan bo'lsa) tugagan sana */
export interface StageVisit {
  stage: AnalyticsStage
  start: Date
  end: Date | null
}

export function stageVisits(app: Pick<Application, 'history' | 'approvedAt' | 'status'>): StageVisit[] {
  const visits: StageVisit[] = []
  const submit = firstOf(app, 'SUBMIT')
  if (app.approvedAt && (submit || app.status === 'DRAFT')) {
    visits.push({
      stage: 'SUBMISSION',
      start: parseDay(app.approvedAt),
      end: submit ? new Date(submit.at) : null,
    })
  }
  app.history.forEach((h, i) => {
    const stage = STAGE_OF[h.toStatus]
    if (!stage) return
    const next = app.history[i + 1]
    // Tashkilot bloklanib to'xtagan bosqich Markazning kechikishi emas
    if (next?.action === 'BLOCK') return
    visits.push({ stage, start: new Date(h.at), end: next ? new Date(next.at) : null })
  })
  return visits
}

export function employeeVisits(
  users: { submittedAt: string | null; decidedAt: string | null; status: string }[],
): StageVisit[] {
  return users
    .filter((u) => u.submittedAt && (u.decidedAt || u.status === 'PENDING'))
    .map((u) => ({
      stage: 'EMPLOYEE_APPROVAL' as const,
      start: new Date(u.submittedAt!),
      end: u.decidedAt ? new Date(u.decidedAt) : null,
    }))
}

/** Bosqich necha ish kuni davom etgan: boshlangan kun hisoblanmaydi (Nizomdagi "... ish kuni ichida") */
export const visitWorkDays = (v: StageVisit, today: Date) => workDaysBetween(v.start, v.end ?? today)

export function stageStats(
  visits: StageVisit[],
  stages: readonly AnalyticsStage[],
  from: string,
  to: string,
  today: Date,
): StageStats[] {
  return stages.map((stage) => {
    const normDays = STAGE_NORM_WORKDAYS[stage]
    const own = visits.filter((v) => v.stage === stage)
    const done = own.filter((v) => v.end && inRange(dayOf(v.end), from, to))
    const durations = done.map((v) => visitWorkDays(v, today))
    return {
      stage,
      normDays,
      completed: done.length,
      onTime: durations.filter((d) => d <= normDays).length,
      avgDays: durations.length ? +(durations.reduce((s, d) => s + d, 0) / durations.length).toFixed(1) : null,
      overdueNow: own.filter((v) => !v.end && visitWorkDays(v, today) > normDays).length,
    }
  })
}

function onTimeRate(stats: StageStats[]): number | null {
  const completed = stats.reduce((s, x) => s + x.completed, 0)
  return completed ? stats.reduce((s, x) => s + x.onTime, 0) / completed : null
}

// --- Yig'ma ----------------------------------------------------------------------------------------------------

export const APPLICATION_STAGES: readonly AnalyticsStage[] = [
  'SUBMISSION',
  'CENTER_REVIEW',
  'SPATIAL_REVIEW',
  'PUBLICATION',
]

export type AnalyticsApp = Pick<
  Application,
  'history' | 'approvedAt' | 'status' | 'soatoCode' | 'documentTypeCode' | 'organization'
>

export interface SummaryOptions {
  from: string
  to: string
  today: Date
  /** Barcha viloyat va hujjat turlari — nol qiymatlilari ham ko'rinsin (bo'shliq ham ma'lumot) */
  regionCodes: string[]
  documentTypeCodes: string[]
  /** Xodim arizalari (Nizom 21-band); berilmasa bu bosqich hisoblanmaydi */
  employees?: { submittedAt: string | null; decidedAt: string | null; status: string }[]
  includeOrganizations: boolean
}

export function periodKpis(
  apps: AnalyticsApp[],
  visits: StageVisit[],
  from: string,
  to: string,
  today: Date,
): PeriodKpis {
  const flow = emptyFlow()
  for (const a of apps) for (const e of flowEvents(a)) if (inRange(e.day, from, to)) flow[e.kind]++
  return { ...flow, onTimeRate: onTimeRate(stageStats(visits, APPLICATION_STAGES, from, to, today)) }
}

export function summarize(apps: AnalyticsApp[], o: SummaryOptions): AnalyticsSummary {
  const { from, to, today } = o
  const visits = apps.flatMap(stageVisits)
  const granularity = granularityFor(from, to)
  const prev = previousRange(from, to)

  const starts = bucketStarts(from, to, granularity)
  const trend: TrendBucket[] = starts.map((start) => ({ start, ...emptyFlow() }))
  const bucketOf = (day: string) => {
    for (let i = starts.length - 1; i >= 0; i--) if (starts[i] <= day) return trend[i]
    return null
  }

  const types = new Map(o.documentTypeCodes.map((c) => [c, 0]))
  const regions = new Map(o.regionCodes.map((c) => [c, { code: c, received: 0, registered: 0 }]))
  const reasons = new Map(RETURN_REASONS.map((r) => [r, 0]))
  const orgs = new Map<string, OrganizationStats>()
  const orgOf = (a: AnalyticsApp) => {
    let s = orgs.get(a.organization.id)
    if (!s) {
      s = {
        id: a.organization.id,
        name: a.organization.name,
        received: 0,
        registered: 0,
        returned: 0,
        lateSubmissions: 0,
      }
      orgs.set(a.organization.id, s)
    }
    return s
  }

  for (const a of apps) {
    const region = regions.get(a.soatoCode.slice(0, 4))
    for (const e of flowEvents(a)) {
      if (!inRange(e.day, from, to)) continue
      bucketOf(e.day)![e.kind]++
      if (e.kind === 'registered') types.set(a.documentTypeCode, (types.get(a.documentTypeCode) ?? 0) + 1)
      if (region && (e.kind === 'received' || e.kind === 'registered')) region[e.kind]++
      if (e.kind !== 'published') orgOf(a)[e.kind]++
    }
    for (const h of a.history) {
      if (h.action === 'RETURN' && inRange(dayOf(h.at), from, to))
        for (const r of h.reasons ?? []) reasons.set(r, (reasons.get(r) ?? 0) + 1)
    }
    const submission = stageVisits(a).find((v) => v.stage === 'SUBMISSION')
    if (
      submission?.end &&
      inRange(dayOf(submission.end), from, to) &&
      visitWorkDays(submission, today) > STAGE_NORM_WORKDAYS.SUBMISSION
    )
      orgOf(a).lateSubmissions++
  }

  const stages = o.employees ? [...APPLICATION_STAGES, 'EMPLOYEE_APPROVAL' as const] : APPLICATION_STAGES
  const allVisits = o.employees ? [...visits, ...employeeVisits(o.employees)] : visits

  return {
    from,
    to,
    granularity,
    current: periodKpis(apps, visits, from, to, today),
    previous: periodKpis(apps, visits, prev.from, prev.to, today),
    trend: trimLeadingEmpty(trend),
    documentTypes: [...types].map(([code, registered]) => ({ code, registered })),
    regions: [...regions.values()],
    returnReasons: [...reasons].map(([reason, count]) => ({ reason, count })),
    stages: stageStats(allVisits, stages, from, to, today),
    organizations: o.includeOrganizations
      ? [...orgs.values()].sort((a, b) => b.received - a.received || a.name.localeCompare(b.name))
      : null,
  }
}

/**
 * Tizim ishga tushgunga qadar bo'sh davrlar diagrammada "pasayish" bo'lib ko'rinmasin: birinchi voqeagacha bo'lgan
 * bo'sh nuqtalar tashlanadi. Hammasi bo'sh bo'lsa — o'zgarishsiz (bo'sh davr ham javob).
 */
export function trimLeadingEmpty(trend: TrendBucket[]): TrendBucket[] {
  const first = trend.findIndex((b) => b.received + b.registered + b.returned + b.published > 0)
  return first <= 0 ? trend : trend.slice(first)
}

/** Shundan kichik asosdan foiz chalg'itadi (1 → 11 = "+1000%") — faqat oldingi qiymat ko'rsatiladi */
export const MIN_CHANGE_BASE = 5

/** Ulushdagi o'zgarish; oldingi davrda ma'lumot juda kam bo'lsa — taqqoslanmaydi (null) */
export function change(current: number, previous: number): number | null {
  return previous >= MIN_CHANGE_BASE ? (current - previous) / previous : null
}
