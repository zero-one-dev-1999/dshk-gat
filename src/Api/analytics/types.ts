/**
 * Bosh sahifa tahliliy ko'rsatkichlari. Asos:
 *  - Nizom 10-band: Markaz ma'lumotlarning belgilangan muddatda kiritilishini monitoring qiladi va
 *    yig'ma hisobotni Milliy qo'mitaga taqdim etadi;
 *  - TZ (E1, 5–6-qadamlar): ko'rsatkichlar jadval, diagramma yoki tematik xarita ko'rinishida;
 *  - TZ 4.1.3.2: rahbar — hisobotlar va tahliliy ma'lumotlar.
 */
import type { ReturnReason } from '@/Api/applications/types'

/** Tez tanlanadigan davrlar — kalendar bo'yicha, bugungi kungacha. Hisobot davriyligi hozircha bizning qarorimiz */
export const ANALYTICS_PERIODS = ['month', 'quarter', 'year'] as const
export type AnalyticsPeriod = (typeof ANALYTICS_PERIODS)[number]

export interface AnalyticsParams {
  /** YYYY-MM-DD, ikkalasi ham kiradi */
  from: string
  to: string
  /** Viloyat SOATO kodi (4 xona) */
  regionCode?: string
}

/** Davr ichidagi oqim */
export interface FlowCounts {
  /** Birinchi marta Markazga yuborilgan arizalar */
  received: number
  /** Hisobga olingan — Markaz qabul qilib ID bergan (Nizom 28-band) */
  registered: number
  /** Markaz tashkilotga qaytargan holatlar (Nizom 29-band); bitta ariza bir necha marta qaytishi mumkin */
  returned: number
  /** Ma'lumotlar bazasiga joylangan (Nizom 32-band) */
  published: number
}

export interface PeriodKpis extends FlowCounts {
  /** Davrda yakunlangan bosqichlarning muddatida bajarilgan ulushi, 0..1; bosqich bo'lmasa null */
  onTimeRate: number | null
}

export interface TrendBucket extends FlowCounts {
  /** Hafta (dushanba) yoki oy boshi, YYYY-MM-DD */
  start: string
}

/**
 * Nizomdagi muddatli bosqichlar:
 *  SUBMISSION — tasdiqlangandan keyin arizani yuborish, 10 ish kuni (26-band);
 *  CENTER_REVIEW — Markaz tahlili, 3 ish kuni (27-band);
 *  SPATIAL_REVIEW — fazoviy ma'lumotlar, 5 ish kuni (31-band);
 *  PUBLICATION — Markaz tasdig'i va bazaga joylash, 1 ish kuni (32-band);
 *  EMPLOYEE_APPROVAL — xodimni ro'yxatdan o'tkazish, 2 ish kuni (21-band).
 */
export const ANALYTICS_STAGES = [
  'SUBMISSION',
  'CENTER_REVIEW',
  'SPATIAL_REVIEW',
  'PUBLICATION',
  'EMPLOYEE_APPROVAL',
] as const
export type AnalyticsStage = (typeof ANALYTICS_STAGES)[number]

export interface StageStats {
  stage: AnalyticsStage
  normDays: number
  /** Davrda yakunlangan */
  completed: number
  onTime: number
  /** Yakunlanganlarning o'rtacha davomiyligi, ish kunida */
  avgDays: number | null
  /** Hozir ochiq va muddati o'tgan (davrdan qat'i nazar — "bugun") */
  overdueNow: number
}

export interface OrganizationStats {
  id: string
  name: string
  received: number
  registered: number
  returned: number
  /** 10 ish kunidan kech yuborilgan (Nizom 26-band) */
  lateSubmissions: number
}

export interface AnalyticsSummary {
  from: string
  to: string
  granularity: 'week' | 'month'
  current: PeriodKpis
  /** Undan oldingi teng uzunlikdagi davr — o'zgarishni ko'rsatish uchun */
  previous: PeriodKpis
  trend: TrendBucket[]
  documentTypes: { code: string; registered: number }[]
  regions: { code: string; received: number; registered: number }[]
  returnReasons: { reason: ReturnReason; count: number }[]
  stages: StageStats[]
  /** Faqat REPORT_READ ruxsati bilan */
  organizations: OrganizationStats[] | null
}
