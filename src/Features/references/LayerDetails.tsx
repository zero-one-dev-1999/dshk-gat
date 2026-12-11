import { TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { LayerSpec } from '@/Api/references/types'
import { Badge } from '@/Components/ui/badge'
import { Card } from '@/Components/ui/card'

import FieldsTable from './FieldsTable'

export default function LayerDetails({ layer }: { layer: LayerSpec }) {
  const { t } = useTranslation()
  return (
    <Card className="gap-5 px-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-lg font-semibold">{layer.title}</h3>
          <Badge variant="outline" className="font-mono">
            {layer.name}
          </Badge>
          <Badge variant="secondary">{t(`references.geometry.${layer.geometryType}`)}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">{layer.description}</p>
        <p className="text-xs text-muted-foreground">
          {t('references.source')}: {layer.source}
        </p>
      </div>

      {layer.sourceNote && (
        <div className="flex gap-3 rounded-lg border border-status-returned/40 bg-status-returned/10 p-3 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-status-returned" />
          <div>
            <p className="font-medium">{t('references.sourceNote')}</p>
            <p className="text-muted-foreground">{layer.sourceNote}</p>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <h4 className="font-medium">{t('references.fields')}</h4>
        {layer.fields.length ? (
          <FieldsTable fields={layer.fields} />
        ) : (
          <p className="text-sm text-muted-foreground">{t('references.noFields')}</p>
        )}
      </div>
    </Card>
  )
}
