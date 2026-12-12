import { useTranslation } from 'react-i18next'
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts'

import type { AnalyticsSummary } from '@/Api/analytics/types'
import ChartCard from '@/Components/common/ChartCard'
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/Components/ui/chart'
import { formatDate } from '@/Lib/format'

import DataTable from './DataTable'
import { SERIES, SERIES_COLOR } from './series'

/** Arizalar oqimi: kelib tushgan, hisobga olingan va qaytarilgan — haftalab yoki oylab */
export default function TrendChart({
  data,
  loading,
  className,
}: {
  data: AnalyticsSummary | undefined
  loading: boolean
  className?: string
}) {
  const { t } = useTranslation()
  const weekly = data?.granularity === 'week'
  // Oy nomlari tarjimadan: brauzerlarning Intl'ida o'zbekcha oy nomlari har doim ham yo'q ("2026 M08" chiqadi)
  const month = (day: string) => Number(day.slice(5, 7))
  const tick = (day: string) => (weekly ? formatDate(day).slice(0, 5) : t(`analytics.monthShort.m${month(day)}`))
  const fullLabel = (day: string) =>
    weekly
      ? t('analytics.trend.weekOf', { date: formatDate(day) })
      : `${t(`analytics.monthLong.m${month(day)}`)} ${day.slice(0, 4)}`

  const config = Object.fromEntries(
    SERIES.map((s) => [s, { label: t(`analytics.series.${s}`), color: SERIES_COLOR[s] }]),
  ) satisfies ChartConfig
  const trend = data?.trend ?? []
  const empty = !trend.some((b) => b.received + b.registered + b.returned > 0)

  return (
    <ChartCard
      className={className}
      title={t('analytics.trend.title')}
      description={t(weekly ? 'analytics.trend.weekly' : 'analytics.trend.monthly')}
      footnote={t(weekly ? 'analytics.trend.partialWeek' : 'analytics.trend.partialMonth')}
      loading={loading && !data}
      empty={empty}
      chart={
        <ChartContainer config={config} className="aspect-auto h-64 w-full">
          <LineChart data={trend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="start"
              tickFormatter={tick}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={16}
            />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
            <ChartTooltip
              cursor
              content={
                <ChartTooltipContent indicator="line" labelFormatter={(_, p) => fullLabel(p[0]?.payload.start)} />
              }
            />
            <ChartLegend content={<ChartLegendContent />} />
            {SERIES.map((s) => (
              <Line
                key={s}
                dataKey={s}
                type="linear"
                stroke={`var(--color-${s})`}
                strokeWidth={2}
                dot={trend.length <= 6 ? { r: 3, strokeWidth: 0, fill: `var(--color-${s})` } : false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }}
              />
            ))}
          </LineChart>
        </ChartContainer>
      }
      table={
        <DataTable
          head={[t('analytics.table.period'), ...SERIES.map((s) => t(`analytics.series.${s}`))]}
          rows={trend.map((b) => ({ key: b.start, cells: [fullLabel(b.start), b.received, b.registered, b.returned] }))}
        />
      }
    />
  )
}
