import { useTranslation } from 'react-i18next'

import type { AnalyticsSummary } from '@/Api/analytics/types'
import ChartCard from '@/Components/common/ChartCard'
import { Badge } from '@/Components/ui/badge'
import { useLookups } from '@/Features/applications/useLookups'

import BarList from './BarList'
import DataTable from './DataTable'

interface CardProps {
  data: AnalyticsSummary | undefined
  loading: boolean
}

/** Nizomning 29-bandidagi sabablar. Bitta qaytarishda bir nechta sabab bo'lishi mumkin — yig'indisi qaytarishlardan ko'p */
export function ReturnReasonsCard({ data, loading }: CardProps) {
  const { t } = useTranslation()
  const rows = [...(data?.returnReasons ?? [])].sort((a, b) => b.count - a.count)
  return (
    <ChartCard
      title={t('analytics.returnReasons.title')}
      description={t('analytics.returnReasons.description')}
      loading={loading && !data}
      empty={!rows.some((r) => r.count > 0)}
      chart={
        <BarList
          rows={rows.map((r) => ({
            key: r.reason,
            label: t(`returnReasons.${r.reason}`),
            values: [{ series: 'returned', value: r.count }],
          }))}
        />
      }
      table={
        <DataTable
          head={[t('analytics.returnReasons.reason'), t('analytics.returnReasons.count')]}
          rows={rows.map((r) => ({ key: r.reason, cells: [t(`returnReasons.${r.reason}`), r.count] }))}
        />
      }
    />
  )
}

/** Davrda hisobga olingan hujjatlar, 3-ilova bo'yicha turlar */
export function DocumentTypesCard({ data, loading }: CardProps) {
  const { t } = useTranslation()
  const { documentTypeName } = useLookups()
  const rows = [...(data?.documentTypes ?? [])].sort((a, b) => b.registered - a.registered)
  const label = (code: string) => (
    <span className="flex items-start gap-2">
      <Badge variant="secondary" className="shrink-0">
        {code}
      </Badge>
      <span>{documentTypeName(code)}</span>
    </span>
  )
  return (
    <ChartCard
      title={t('analytics.documentTypes.title')}
      description={t('analytics.documentTypes.description')}
      loading={loading && !data}
      empty={!rows.some((r) => r.registered > 0)}
      chart={
        <BarList
          rows={rows.map((r) => ({
            key: r.code,
            label: label(r.code),
            values: [{ series: 'registered', value: r.registered }],
          }))}
        />
      }
      table={
        <DataTable
          head={[t('analytics.documentTypes.type'), t('analytics.series.registered')]}
          rows={rows.map((r) => ({ key: r.code, cells: [`${r.code} — ${documentTypeName(r.code)}`, r.registered] }))}
        />
      }
    />
  )
}

/** Viloyatlar kesimi: qayerdan ariza kelyapti, qayerda bo'shliq bor (nol qiymatlilar ham ko'rinadi) */
export function RegionsCard({ data, loading }: CardProps) {
  const { t } = useTranslation()
  const { soatoName } = useLookups()
  const rows = [...(data?.regions ?? [])].sort(
    (a, b) => b.received - a.received || b.registered - a.registered || a.code.localeCompare(b.code),
  )
  return (
    <ChartCard
      title={t('analytics.regions.title')}
      description={t('analytics.regions.description')}
      loading={loading && !data}
      empty={!rows.some((r) => r.received + r.registered > 0)}
      chart={
        <BarList
          inline
          legend={['received', 'registered']}
          rows={rows.map((r) => ({
            key: r.code,
            label: soatoName(r.code),
            values: [
              { series: 'received', value: r.received },
              { series: 'registered', value: r.registered },
            ],
          }))}
        />
      }
      table={
        <DataTable
          head={[t('analytics.regions.region'), t('analytics.series.received'), t('analytics.series.registered')]}
          rows={rows.map((r) => ({ key: r.code, cells: [soatoName(r.code), r.received, r.registered] }))}
        />
      }
    />
  )
}

/** Rahbar uchun: tashkilotlar faolligi va intizomi (kech yuborish — Nizom 26-band) */
export function OrganizationsCard({ data, loading }: CardProps) {
  const { t } = useTranslation()
  const rows = data?.organizations ?? []
  return (
    <ChartCard
      title={t('analytics.organizations.title')}
      description={t('analytics.organizations.description')}
      loading={loading && !data}
      empty={rows.length === 0}
      chart={
        <DataTable
          head={[
            t('analytics.organizations.organization'),
            t('analytics.series.received'),
            t('analytics.series.registered'),
            t('analytics.series.returned'),
            t('analytics.organizations.lateSubmissions'),
          ]}
          rows={rows.map((o) => ({
            key: o.id,
            cells: [o.name, o.received, o.registered, o.returned, o.lateSubmissions],
          }))}
        />
      }
    />
  )
}
