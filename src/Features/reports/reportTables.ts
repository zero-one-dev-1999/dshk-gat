/**
 * Yig'ma hisobot jadvallari — sahifa ham, Excel fayli ham shu modeldan quriladi. Shunday qilib ekranda
 * ko'ringan raqam faylga boshqacha tushib qolmaydi.
 */
import type { TFunction } from 'i18next'

import { change } from '@/Api/analytics/analyticsRules'
import type { ConsolidatedReport } from '@/Api/reports/types'
import { periodTypeOf, sumBy } from '@/Api/reports/reportRules'

/** Ulush (0..1) — ekranda "84%", Excel'da foiz formatidagi son. signed — o'zgarish (+/-) */
export type RatioCell = { ratio: number; signed?: boolean }
/** Sana — ekranda dd.MM.yyyy, Excel'da sana turi */
export type DateCell = { date: string }
export type ReportCell = string | number | null | RatioCell | DateCell

export interface ReportSection {
  id: 'kpis' | 'regions' | 'documentTypes' | 'stages' | 'returnReasons' | 'organizations' | 'violations'
  title: string
  /** Excel varag'i nomi (31 belgigacha) */
  sheet: string
  note?: string
  head: string[]
  rows: ReportCell[][]
  total?: ReportCell[]
  /** Qatorlar bo'lmasa ko'rsatiladigan matn */
  empty?: string
}

export type Translate = TFunction

export interface ReportLabels {
  t: Translate
  regionName: (code: string) => string
  documentTypeName: (code: string) => string
}

export const isRatio = (c: ReportCell): c is RatioCell => typeof c === 'object' && c !== null && 'ratio' in c
export const isDate = (c: ReportCell): c is DateCell => typeof c === 'object' && c !== null && 'date' in c

/**
 * Ustun raqamli (o'ngga tekislanadi): birinchi ustun — har doim nom; qolganlari mazmuniga qarab (sana ham raqamdek).
 * Ko'pchilik bo'yicha: sanalar orasidagi bitta 'davom etmoqda' ustunni matnli qilib qo'ymasin.
 */
export const numericColumns = (s: Pick<ReportSection, 'head' | 'rows'>) =>
  s.head.map((_, i) => i > 0 && s.rows.filter((r) => typeof r[i] === 'string').length * 2 <= s.rows.length)

/** "Noyabr 2026", "2026-yil 4-chorak", "2026-yil" */
export function periodLabel(key: string, t: Translate): string {
  const type = periodTypeOf(key)
  const year = key.slice(0, 4)
  if (type === 'month') {
    // Rus tilida oy nomi kichik harf bilan saqlangan (gap ichida shunday) — sarlavhada bosh harf
    const label = t('reports.monthLabel', { month: t(`analytics.monthLong.m${Number(key.slice(5))}`), year })
    return label.charAt(0).toUpperCase() + label.slice(1)
  }
  if (type === 'quarter') return t('reports.quarterLabel', { quarter: key.slice(6), year })
  return t('reports.yearLabel', { year })
}

const ratioOrNull = (n: number | null): RatioCell | null => (n === null ? null : { ratio: n })
const changeCell = (current: number, previous: number): RatioCell | null => {
  const c = change(current, previous)
  return c === null ? null : { ratio: c, signed: true }
}

export function buildReportSections(r: ConsolidatedReport, { t, regionName, documentTypeName }: ReportLabels) {
  const col = (key: string) => t(`reports.cols.${key}`)
  const total = t('reports.total')
  const flow = ['received', 'registered', 'returned', 'published'] as const

  const kpis: ReportSection = {
    id: 'kpis',
    title: t('reports.sections.kpis.title'),
    sheet: t('reports.sections.kpis.sheet'),
    note: t('reports.sections.kpis.note'),
    head: [col('indicator'), col('current'), col('previous'), col('change')],
    rows: [
      ...flow.map((k) => [col(k), r.current[k], r.previous[k], changeCell(r.current[k], r.previous[k])]),
      [
        col('onTimeRate'),
        ratioOrNull(r.current.onTimeRate),
        ratioOrNull(r.previous.onTimeRate),
        // Ulushlar farqi foiz bandida (p.p.) — ulushning ulushi chalg'itadi
        r.current.onTimeRate !== null && r.previous.onTimeRate !== null
          ? t('analytics.points', { value: signed(Math.round((r.current.onTimeRate - r.previous.onTimeRate) * 100)) })
          : null,
      ],
      [col('registryTotal'), r.registryTotal, null, null],
    ],
  }

  const regions: ReportSection = {
    id: 'regions',
    title: t('reports.sections.regions.title'),
    sheet: t('reports.sections.regions.sheet'),
    note: t('reports.sections.regions.note'),
    head: [col('region'), ...flow.map(col), col('violations'), col('registryTotal')],
    rows: r.regions.map((x) => [regionName(x.code), ...flow.map((k) => x[k]), x.violations, x.registryTotal]),
    total: [
      total,
      ...flow.map((k) => sumBy(r.regions, (x) => x[k])),
      sumBy(r.regions, (x) => x.violations),
      sumBy(r.regions, (x) => x.registryTotal),
    ],
  }

  const documentTypes: ReportSection = {
    id: 'documentTypes',
    title: t('reports.sections.documentTypes.title'),
    sheet: t('reports.sections.documentTypes.sheet'),
    head: [col('documentType'), col('registered'), col('published'), col('registryTotal')],
    rows: r.documentTypes.map((x) => [
      `${x.code} — ${documentTypeName(x.code)}`,
      x.registered,
      x.published,
      x.registryTotal,
    ]),
    total: [
      total,
      sumBy(r.documentTypes, (x) => x.registered),
      sumBy(r.documentTypes, (x) => x.published),
      sumBy(r.documentTypes, (x) => x.registryTotal),
    ],
  }

  const stages: ReportSection = {
    id: 'stages',
    title: t('reports.sections.stages.title'),
    sheet: t('reports.sections.stages.sheet'),
    note: t('reports.sections.stages.note'),
    head: [col('stage'), col('norm'), col('completed'), col('onTime'), col('share'), col('avg'), col('overdueNow')],
    rows: r.stages.map((s) => [
      stageName(s.stage, t),
      s.normDays,
      s.completed,
      s.onTime,
      s.completed ? { ratio: s.onTime / s.completed } : null,
      s.avgDays,
      s.overdueNow,
    ]),
  }

  const reasons = [...r.returnReasons].sort((a, b) => b.count - a.count)
  const returnReasons: ReportSection = {
    id: 'returnReasons',
    title: t('reports.sections.returnReasons.title'),
    sheet: t('reports.sections.returnReasons.sheet'),
    note: t('reports.sections.returnReasons.note'),
    head: [col('reason'), col('count')],
    rows: reasons.map((x) => [t(`returnReasons.${x.reason}`), x.count]),
  }

  const organizations: ReportSection = {
    id: 'organizations',
    title: t('reports.sections.organizations.title'),
    sheet: t('reports.sections.organizations.sheet'),
    note: t('reports.sections.organizations.note'),
    head: [col('organization'), ...flow.map(col), col('lateSubmissions')],
    rows: r.organizations.map((o) => [o.name, ...flow.map((k) => o[k]), o.lateSubmissions]),
    total: r.organizations.length
      ? [
          total,
          ...flow.map((k) => sumBy(r.organizations, (o) => o[k])),
          sumBy(r.organizations, (o) => o.lateSubmissions),
        ]
      : undefined,
    empty: t('reports.sections.organizations.empty'),
  }

  const violations: ReportSection = {
    id: 'violations',
    title: t('reports.sections.violations.title'),
    sheet: t('reports.sections.violations.sheet'),
    note: t('reports.sections.violations.note'),
    head: [
      col('application'),
      col('organization'),
      col('stage'),
      col('started'),
      col('finished'),
      col('days'),
      col('norm'),
    ],
    rows: r.violations.map((v) => [
      v.documentId ? `${v.number} (${v.documentId})` : v.number,
      v.organizationName,
      stageName(v.stage, t),
      { date: v.startedAt },
      v.finishedAt ? { date: v.finishedAt } : col('ongoing'),
      v.days,
      v.normDays,
    ]),
    empty: t('reports.sections.violations.empty'),
  }

  return [kpis, regions, documentTypes, stages, returnReasons, organizations, violations]
}

const signed = (n: number) => (n > 0 ? `+${n}` : String(n))

const stageName = (stage: string, t: Translate) =>
  `${t(`analytics.stages.${stage}.name`)} (${t(`analytics.stages.${stage}.basis`)})`

/** Hisobot fayli nomi: yigma-hisobot-2026-11.xlsx */
export const reportFileName = (period: string, ext: string) => `yigma-hisobot-${period}.${ext}`
