import { Globe2, ListChecks } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'

import type { LayerGroup, LayerSpec } from '@/Api/references/types'
import { useLayerCatalog } from '@/Api/references/useReferences'
import { Badge } from '@/Components/ui/badge'
import { Card } from '@/Components/ui/card'
import { cn } from '@/Lib/utils'

import FieldsTable from './FieldsTable'
import LayerDetails from './LayerDetails'
import TableSkeleton from './TableSkeleton'

const GROUP_ORDER: LayerGroup[] = ['MAIN', 'TRANSPORT', 'ENGINEERING', 'GEOLOGY', 'ENVIRONMENT']
/** `?layer=` da qatlam nomi; bo'sh bo'lsa umumiy maydonlar ko'rsatiladi */
const COMMON = 'common'

export default function LayersTab() {
  const { t } = useTranslation()
  const { data, isPending } = useLayerCatalog()
  const [params, setParams] = useSearchParams()
  const selectedName = params.get('layer') ?? COMMON

  if (isPending || !data) return <TableSkeleton rows={8} />

  const selected = data.layers.find((l) => l.name === selectedName)
  const select = (name: string) =>
    setParams(
      (p) => {
        p.set('layer', name)
        return p
      },
      { replace: true },
    )

  const itemClass = (active: boolean) =>
    cn(
      'flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors',
      active ? 'bg-primary text-primary-foreground' : 'hover:bg-accent',
    )

  const renderLayer = (l: LayerSpec) => (
    <li key={l.name}>
      <button type="button" className={itemClass(l.name === selectedName)} onClick={() => select(l.name)}>
        <span className="min-w-0">
          <span className="block truncate">{l.title}</span>
          <span className="block truncate font-mono text-xs opacity-70">{l.name}</span>
        </span>
        <span className="shrink-0 text-xs opacity-70">{l.fields.length}</span>
      </button>
    </li>
  )

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
      <Card className="gap-0 py-3 lg:sticky lg:top-0 lg:max-h-[calc(100svh-12rem)] lg:overflow-y-auto">
        <div className="space-y-4 px-3">
          <div className="flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
            <Globe2 className="size-4 shrink-0" />
            {t('references.coordinateSystem')}:{' '}
            <span className="font-medium text-foreground">{data.coordinateSystem}</span>
          </div>
          <button type="button" className={itemClass(selectedName === COMMON)} onClick={() => select(COMMON)}>
            <span className="flex items-center gap-2">
              <ListChecks className="size-4" />
              {t('references.commonFields')}
            </span>
            <span className="text-xs opacity-70">{data.commonFields.length}</span>
          </button>
          {GROUP_ORDER.map((group) => {
            const layers = data.layers.filter((l) => l.group === group)
            if (!layers.length) return null
            return (
              <div key={group} className="space-y-1">
                <p className="flex items-center justify-between px-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {t(`references.groups.${group}`)}
                  <Badge variant="secondary">{layers.length}</Badge>
                </p>
                <ul className="space-y-0.5">{layers.map(renderLayer)}</ul>
              </div>
            )
          })}
        </div>
      </Card>

      {selected ? (
        <LayerDetails layer={selected} />
      ) : (
        <Card className="gap-4 px-6">
          <div>
            <h3 className="text-lg font-semibold">{t('references.commonFields')}</h3>
            <p className="text-sm text-muted-foreground">{t('references.commonFieldsHint')}</p>
          </div>
          <FieldsTable fields={data.commonFields} />
        </Card>
      )}
    </div>
  )
}
