/**
 * Yig'ma hisobot. Asos:
 *  - Nizom 10-band: Markaz ma'lumotlarning belgilangan muddatda kiritilishini monitoring qiladi va yig'ma
 *    hisobotni Milliy qo'mitaga taqdim etadi;
 *  - TZ 4.1.4.1, 12-band: hisobotlar to'g'ri shakllanadi va eksport qilinadi.
 *
 * Davriylik va shakl normativda belgilanmagan — hozircha bizning qarorimiz (oy, chorak, yil). Milliy qo'mitaning
 * shabloni kelsa, jadvallar shu turlar asosida qayta tuziladi.
 */
import type { AnalyticsStage, FlowCounts, PeriodKpis, StageStats } from '@/Api/analytics/types'
import type { ReturnReason } from '@/Api/applications/types'

export const REPORT_PERIOD_TYPES = ['month', 'quarter', 'year'] as const
export type ReportPeriodType = (typeof REPORT_PERIOD_TYPES)[number]

export interface ReportParams {
  /** Hisobot davri: oy — 2026-11, chorak — 2026-Q4, yil — 2026 */
  period: string
}

export interface ReportRegionRow extends FlowCounts {
  /** Viloyat SOATO kodi */
  code: string
  /** Davrdagi muddat buzilishlari */
  violations: number
  /** Davr oxiriga reyestrdagi hujjatlar soni (jamlanma) */
  registryTotal: number
}

export interface ReportDocumentTypeRow {
  code: string
  registered: number
  published: number
  registryTotal: number
}

export interface ReportOrganizationRow extends FlowCounts {
  id: string
  name: string
  /**
   * 10 ish kunidan kech yuborilgan (Nizom 26-band). Tashkilot javob beradigan yagona muddat shu — Markaz va GIS
   * bosqichlaridagi kechikishlar tashkilotga yozilmaydi.
   */
  lateSubmissions: number
}

/** Nizomdagi muddatdan oshgan bosqich: davrda kech yakunlangan yoki hozir ham ochiq va kechikayotgan */
export interface ReportViolation {
  applicationId: string
  number: string
  documentId: string | null
  organizationName: string
  stage: AnalyticsStage
  startedAt: string
  /** null — bosqich hali yakunlanmagan */
  finishedAt: string | null
  /** Ish kunida */
  days: number
  normDays: number
}

export interface ConsolidatedReport {
  period: string
  from: string
  to: string
  /** Davr tugaganmi; tugamagan bo'lsa `to` — bugun */
  complete: boolean
  /** Taqqoslash davri: oldingi kalendar davrining shu uzunlikdagi qismi */
  previousFrom: string
  previousTo: string
  generatedAt: string
  current: PeriodKpis
  previous: PeriodKpis
  /** Davr oxiriga reyestrdagi hujjatlar jami */
  registryTotal: number
  regions: ReportRegionRow[]
  documentTypes: ReportDocumentTypeRow[]
  stages: StageStats[]
  returnReasons: { reason: ReturnReason; count: number }[]
  organizations: ReportOrganizationRow[]
  violations: ReportViolation[]
}
