import { AlarmClock } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { AnalyticsSummary } from '@/Api/analytics/types'
import ChartCard from '@/Components/common/ChartCard'
import { Progress } from '@/Components/ui/progress'
import { formatNumber, formatPercent } from '@/Lib/format'

import DataTable from './DataTable'

/** Nizomdagi muddatlarga rioya (10-band: Markaz muddatlarni monitoring qiladi) — har bosqich alohida */
export default function StageCompliance({ data, loading }: { data: AnalyticsSummary | undefined; loading: boolean }) {
  const { t } = useTranslation()
  const stages = data?.stages ?? []
  const rate = (onTime: number, completed: number) => (completed ? onTime / completed : null)
  const days = (n: number | null) => (n === null ? '—' : formatNumber(n, 1))

  return (
    <ChartCard
      title={t('analytics.stages.title')}
      description={t('analytics.stages.description')}
      loading={loading && !data}
      empty={stages.length === 0}
      chart={
        <ul className="grid gap-x-8 gap-y-5 md:grid-cols-2">
          {stages.map((s) => {
            const r = rate(s.onTime, s.completed)
            return (
              <li key={s.stage} className="space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{t(`analytics.stages.${s.stage}.name`)}</p>
                    <p className="text-xs text-muted-foreground">
                      {t(`analytics.stages.${s.stage}.basis`)} · {t('analytics.stages.norm', { n: s.normDays })}
                    </p>
                  </div>
                  <p className="shrink-0 text-xl font-semibold">{r === null ? '—' : formatPercent(r)}</p>
                </div>
                <Progress value={r === null ? 0 : r * 100} aria-label={t(`analytics.stages.${s.stage}.name`)} />
                <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {s.completed === 0 ? (
                    <span>{t('analytics.stages.noData')}</span>
                  ) : (
                    <>
                      <span>{t('analytics.stages.onTime', { done: s.onTime, total: s.completed })}</span>
                      <span>{t('analytics.stages.avg', { value: days(s.avgDays) })}</span>
                    </>
                  )}
                  {s.overdueNow > 0 && (
                    <span className="flex items-center gap-1 font-medium text-destructive">
                      <AlarmClock className="size-3.5" aria-hidden />
                      {t('analytics.stages.overdueNow', { n: s.overdueNow })}
                    </span>
                  )}
                </p>
              </li>
            )
          })}
        </ul>
      }
      table={
        <DataTable
          head={[
            t('analytics.stages.stage'),
            t('analytics.stages.normCol'),
            t('analytics.stages.completedCol'),
            t('analytics.stages.onTimeCol'),
            t('analytics.stages.avgCol'),
            t('analytics.stages.overdueCol'),
          ]}
          rows={stages.map((s) => {
            const r = rate(s.onTime, s.completed)
            return {
              key: s.stage,
              cells: [
                `${t(`analytics.stages.${s.stage}.name`)} (${t(`analytics.stages.${s.stage}.basis`)})`,
                s.normDays,
                s.completed,
                r === null ? '—' : `${s.onTime} (${formatPercent(r)})`,
                days(s.avgDays),
                s.overdueNow,
              ],
            }
          })}
        />
      }
    />
  )
}
