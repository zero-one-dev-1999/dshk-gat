import { ArrowDownRight, ArrowUpRight, BadgeCheck, Inbox, Timer, Undo2, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { change } from '@/Api/analytics/analyticsRules'
import type { AnalyticsSummary } from '@/Api/analytics/types'
import { Skeleton } from '@/Components/ui/skeleton'
import { formatPercent } from '@/Lib/format'

import { SERIES_COLOR } from './series'

type Kpi = 'received' | 'registered' | 'returned' | 'onTime'

const ICON: Record<Kpi, LucideIcon> = { received: Inbox, registered: BadgeCheck, returned: Undo2, onTime: Timer }

/** Davr ko'rsatkichlari va oldingi teng davr bilan taqqoslash. O'zgarish baholanmaydi (yaxshi/yomon) — faqat yo'nalish */
export default function KpiTiles({ data, loading }: { data: AnalyticsSummary | undefined; loading: boolean }) {
  const { t } = useTranslation()

  const tiles = (['received', 'registered', 'returned', 'onTime'] as const).map((key) => {
    if (!data) return { key, value: null, previous: null, delta: null }
    if (key === 'onTime') {
      const cur = data.current.onTimeRate
      const prev = data.previous.onTimeRate
      return {
        key,
        value: cur === null ? '—' : formatPercent(cur),
        previous: prev === null ? null : formatPercent(prev),
        delta: cur !== null && prev !== null ? cur - prev : null,
      }
    }
    const cur = data.current[key]
    const prev = data.previous[key]
    return { key, value: String(cur), previous: prev > 0 ? String(prev) : null, delta: change(cur, prev) }
  })

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {tiles.map(({ key, value, previous, delta }) => {
        const Icon = ICON[key]
        return (
          <div key={key} className="space-y-2 rounded-xl border bg-card p-3 sm:p-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Icon
                className="size-4"
                style={key === 'onTime' ? undefined : { color: SERIES_COLOR[key] }}
                aria-hidden
              />
              {t(`analytics.kpi.${key}`)}
            </div>
            {loading && !data ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-semibold sm:text-3xl">{value}</p>
            )}
            <p className="text-xs text-muted-foreground">{t(`analytics.kpi.${key}Hint`)}</p>
            {data && (
              <p className="flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground">
                {delta !== null && delta !== 0 && (
                  <>
                    {delta > 0 ? (
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    ) : (
                      <ArrowDownRight className="size-3.5" aria-hidden />
                    )}
                    <span className="font-medium text-foreground">
                      {key === 'onTime'
                        ? t('analytics.points', { value: `${delta > 0 ? '+' : ''}${Math.round(delta * 100)}` })
                        : `${delta > 0 ? '+' : ''}${formatPercent(delta)}`}
                    </span>
                  </>
                )}
                <span className="whitespace-nowrap">
                  {previous === null ? t('analytics.noPrevious') : t('analytics.previous', { value: previous })}
                </span>
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}
