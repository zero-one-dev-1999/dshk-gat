import { useSearchParams } from 'react-router'

import { periodRange } from '@/Api/analytics/analyticsRules'
import { ANALYTICS_PERIODS, type AnalyticsParams, type AnalyticsPeriod } from '@/Api/analytics/types'

/** Standart davr — chorak: haftalik trend va oldingi chorak bilan taqqoslash ko'rinadi */
const DEFAULT_PERIOD: AnalyticsPeriod = 'quarter'

const isPeriod = (v: string | null): v is AnalyticsPeriod => ANALYTICS_PERIODS.includes(v as AnalyticsPeriod)

/** Davr va viloyat URL'da — sahifani yangilaganda yoki havolani ulashganda saqlanadi */
export function useDashboardFilters() {
  const [searchParams, setSearchParams] = useSearchParams()
  const raw = searchParams.get('period')
  const period = isPeriod(raw) ? raw : DEFAULT_PERIOD
  const regionCode = searchParams.get('region')

  const set = (key: 'period' | 'region', value: string | null) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )

  const params: AnalyticsParams = { ...periodRange(period), ...(regionCode ? { regionCode } : {}) }
  return {
    period,
    regionCode,
    params,
    setPeriod: (p: AnalyticsPeriod) => set('period', p === DEFAULT_PERIOD ? null : p),
    setRegion: (code: string | null) => set('region', code),
  }
}
