import type { ReactNode } from 'react'
import { cn } from '@/Lib/utils'
import { useTranslation } from 'react-i18next'

import { SERIES_COLOR, type Series } from './series'

export interface BarListRow {
  key: string
  label: ReactNode
  values: { series: Series; value: number }[]
}

/**
 * Gorizontal ustunlar ro'yxati (HTML). Normativ nomlar uzun — diagramma o'qi ostiga sig'maydi, bu yerda esa
 * qatorga o'raladi. Har ustun yonida qiymati yozilgan: rang yagona belgi bo'lib qolmasin.
 */
export default function BarList({
  rows,
  legend,
  inline,
}: {
  rows: BarListRow[]
  legend?: Series[]
  /** Nom chapda, ustunlar o'ngda — qisqa nomli uzun ro'yxat uchun (viloyatlar) */
  inline?: boolean
}) {
  const { t } = useTranslation()
  const max = Math.max(1, ...rows.flatMap((r) => r.values.map((v) => v.value)))

  return (
    <div className="space-y-3">
      {legend && legend.length > 1 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {legend.map((s) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: SERIES_COLOR[s] }} aria-hidden />
              {t(`analytics.series.${s}`)}
            </li>
          ))}
        </ul>
      )}
      <ul className={inline ? 'space-y-2' : 'space-y-3'}>
        {rows.map((r) => (
          <li
            key={r.key}
            className={cn(inline ? 'grid grid-cols-[minmax(0,2fr)_3fr] items-center gap-3' : 'space-y-1')}
          >
            <div
              className={cn('text-sm leading-snug', inline && 'truncate')}
              title={inline && typeof r.label === 'string' ? r.label : undefined}
            >
              {r.label}
            </div>
            <div className="space-y-1">
              {r.values.map((v) => (
                <div key={v.series} className="flex items-center gap-2" title={t(`analytics.series.${v.series}`)}>
                  <div className="h-2 flex-1 rounded-full bg-muted" aria-hidden>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: v.value > 0 ? `max(${(v.value / max) * 100}%, 4px)` : 0,
                        background: SERIES_COLOR[v.series],
                      }}
                    />
                  </div>
                  <span className="w-9 text-right text-xs font-medium tabular-nums">
                    <span className="sr-only">{t(`analytics.series.${v.series}`)}: </span>
                    {v.value}
                  </span>
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
