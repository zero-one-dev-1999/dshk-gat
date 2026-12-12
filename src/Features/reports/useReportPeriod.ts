import { useSearchParams } from 'react-router'

import { defaultReportPeriod, periodTypeOf, reportPeriodKeys, reportRange } from '@/Api/reports/reportRules'
import type { ReportPeriodType } from '@/Api/reports/types'

/** Standart — oxirgi tugagan oy: hisobot odatda yopilgan davr uchun tuziladi */
const DEFAULT_TYPE: ReportPeriodType = 'month'

/** Hisobot davri URL'da (?period=2026-Q3) — havolani ulashsa, o'sha hisobot ochiladi */
export function useReportPeriod() {
  const [searchParams, setSearchParams] = useSearchParams()
  const today = new Date()
  const fallback = defaultReportPeriod(DEFAULT_TYPE, today)
  const raw = searchParams.get('period')
  const period = raw && reportRange(raw, today) ? raw : fallback
  const type = periodTypeOf(period)!

  const setPeriod = (next: string) => setSearchParams(next === fallback ? {} : { period: next }, { replace: true })

  return {
    period,
    type,
    options: reportPeriodKeys(type, today),
    setPeriod,
    /** Tur almashganda — shu turdagi oxirgi tugagan davr */
    setType: (next: ReportPeriodType) => setPeriod(defaultReportPeriod(next, today)),
  }
}
