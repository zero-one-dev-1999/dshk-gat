import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'

import { useAnalyticsSummary } from '@/Api/analytics/useAnalytics'
import { useAccess } from '@/Api/auth/useAuth'
import { Alert, AlertDescription } from '@/Components/ui/alert'
import { Skeleton } from '@/Components/ui/skeleton'
import { cn } from '@/Lib/utils'

import { analyticsSections } from './analyticsSections'
import { DocumentTypesCard, OrganizationsCard, RegionsCard, ReturnReasonsCard } from './BreakdownCards'
import DashboardFilters from './DashboardFilters'
import KpiTiles from './KpiTiles'
import StageCompliance from './StageCompliance'
import { useDashboardFilters } from './useDashboardFilters'

// Recharts og'ir (~250 kB) — kartochkalar va ro'yxatlar uni kutmasdan chiqsin
const TrendChart = lazy(() => import('./TrendChart'))

/**
 * Bosh sahifa ko'rsatkichlari. Qaysi blok chiqishi ruxsatga bog'liq (analyticsSections), raqamlar esa
 * foydalanuvchi ko'ra oladigan arizalar ustida hisoblanadi (server tomonida).
 */
export default function AnalyticsOverview() {
  const { t } = useTranslation()
  const { data: access } = useAccess()
  const sections = analyticsSections(access)
  const filters = useDashboardFilters()
  const { data, isPending, isFetching, isError } = useAnalyticsSummary(filters.params, sections.size > 0)
  if (sections.size === 0) return null

  const loading = isPending || isFetching
  const props = { data, loading }
  const has = (s: Parameters<typeof sections.has>[0]) => sections.has(s)

  return (
    <section className="space-y-4" aria-busy={loading}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{t('analytics.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('analytics.subtitle')}</p>
        </div>
        <DashboardFilters
          period={filters.period}
          onPeriod={filters.setPeriod}
          region={has('regionFilter') ? { value: filters.regionCode, onChange: filters.setRegion } : undefined}
        />
      </div>

      {isError && (
        <Alert variant="destructive">
          <AlertDescription>{t('analytics.loadError')}</AlertDescription>
        </Alert>
      )}

      {has('kpis') && <KpiTiles {...props} />}

      <div className="grid gap-4 xl:grid-cols-3">
        {has('trend') && (
          <Suspense
            fallback={
              <Skeleton className={cn('h-96 rounded-xl', has('returnReasons') ? 'xl:col-span-2' : 'xl:col-span-3')} />
            }
          >
            <TrendChart {...props} className={cn(has('returnReasons') ? 'xl:col-span-2' : 'xl:col-span-3')} />
          </Suspense>
        )}
        {has('returnReasons') && <ReturnReasonsCard {...props} />}
      </div>

      {has('stages') && <StageCompliance {...props} />}

      {(has('regions') || has('documentTypes')) && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {has('regions') && <RegionsCard {...props} />}
          {has('documentTypes') && <DocumentTypesCard {...props} />}
        </div>
      )}

      {has('organizations') && <OrganizationsCard {...props} />}
    </section>
  )
}
