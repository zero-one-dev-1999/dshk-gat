import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import { ANALYTICS_PERIODS, type AnalyticsPeriod } from '@/Api/analytics/types'
import SearchSelect from '@/Components/common/SearchSelect'
import { Tabs, TabsList, TabsTrigger } from '@/Components/ui/tabs'
import { useLookups } from '@/Features/applications/useLookups'

interface Props {
  period: AnalyticsPeriod
  onPeriod: (p: AnalyticsPeriod) => void
  /** Berilmasa viloyat filtri ko'rsatilmaydi (tashkilot o'z arizalarini ko'radi) */
  region?: { value: string | null; onChange: (code: string | null) => void }
}

/** Diagrammalar ustida bitta qatorda: davr va (reyestrni ko'radiganlarga) viloyat */
export default function DashboardFilters({ period, onPeriod, region }: Props) {
  const { t } = useTranslation()
  const { regionOptions } = useLookups()
  const regionLabel = useId()

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Tabs value={period} onValueChange={(v) => onPeriod(v as AnalyticsPeriod)}>
        <TabsList aria-label={t('analytics.period')}>
          {ANALYTICS_PERIODS.map((p) => (
            <TabsTrigger key={p} value={p}>
              {t(`analytics.periods.${p}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {region && (
        <>
          <span id={regionLabel} className="sr-only">
            {t('analytics.region')}
          </span>
          <SearchSelect
            labelledBy={regionLabel}
            value={region.value}
            onChange={region.onChange}
            options={regionOptions}
            placeholder={t('analytics.allRegions')}
            searchPlaceholder={t('analytics.searchRegion')}
            emptyText={t('common.noData')}
            clearLabel={t('filters.clear')}
            className="w-60"
          />
        </>
      )}
    </div>
  )
}
