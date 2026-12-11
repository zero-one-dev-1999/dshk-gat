import { CircleAlert, FileJson, Info, LoaderCircle } from 'lucide-react'
import { lazy, Suspense, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { apiFieldErrors } from '@/Api/apiError'
import { boundaryAreaHa, parseBoundaryFile } from '@/Api/applications/boundaryRules'
import type { Application, BoundaryGeometry } from '@/Api/applications/types'
import { useUpdateApplication } from '@/Api/applications/useApplications'
import PageLoader from '@/Components/common/PageLoader'
import { Button } from '@/Components/ui/button'
import { Card, CardContent, CardFooter } from '@/Components/ui/card'
import { formatNumber } from '@/Lib/format'

// ArcGIS og'ir — faqat shu qadam ochilganda yuklanadi
const BoundaryMap = lazy(() => import('@/Features/map/BoundaryMap'))

interface StepBoundaryProps {
  app: Application
  onBack: () => void
  onNext: () => void
}

export default function StepBoundary({ app, onBack, onNext }: StepBoundaryProps) {
  const { t } = useTranslation()
  const fileRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<BoundaryGeometry | null>(app.boundary)
  const [error, setError] = useState<string | null>(null)
  const update = useUpdateApplication(app.id)
  const changed = JSON.stringify(draft) !== JSON.stringify(app.boundary)
  const parts = draft?.coordinates.length ?? 0

  const importFile = async (file: File | undefined) => {
    if (!file) return
    const result = parseBoundaryFile(await file.text())
    if (result.ok) {
      setDraft(result.geometry)
      setError(null)
    } else setError(t(`boundary.errors.${result.error}`))
  }

  const save = async () => {
    if (!changed) return onNext()
    try {
      await update.mutateAsync({ boundary: draft })
      onNext()
    } catch (e) {
      const code = apiFieldErrors(e).boundary?.[0]
      if (code) setError(t(`boundary.errors.${code}`))
    }
  }

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Info className="size-4 shrink-0" />
            {t('boundary.intro')}
          </p>
          <input
            ref={fileRef}
            type="file"
            hidden
            accept=".geojson,.json,application/geo+json,application/json"
            onChange={(e) => {
              void importFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
            <FileJson />
            {t('boundary.import')}
          </Button>
        </div>

        {error && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            <CircleAlert className="size-4 shrink-0" />
            {error}
          </p>
        )}

        <Suspense fallback={<PageLoader />}>
          <BoundaryMap
            value={draft}
            onChange={(g) => {
              setDraft(g)
              setError(null)
            }}
            className="h-[min(60svh,560px)] min-h-80"
          />
        </Suspense>

        <dl className="flex flex-wrap gap-x-8 gap-y-1 text-sm">
          <div className="flex gap-2">
            <dt className="text-muted-foreground">{t('boundary.area')}:</dt>
            <dd className="font-medium">
              {draft ? `${formatNumber(boundaryAreaHa(draft))} ${t('boundary.ha')}` : '—'}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-muted-foreground">{t('boundary.parts')}:</dt>
            <dd className="font-medium">{parts}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-muted-foreground">{t('references.coordinateSystem')}:</dt>
            <dd className="font-medium">WGS-84</dd>
          </div>
        </dl>
      </CardContent>
      <CardFooter className="justify-between border-t">
        <Button variant="ghost" onClick={onBack}>
          {t('wizard.back')}
        </Button>
        <Button onClick={save} disabled={update.isPending}>
          {update.isPending && <LoaderCircle className="animate-spin" />}
          {changed ? t('wizard.saveAndNext') : t('wizard.next')}
        </Button>
      </CardFooter>
    </Card>
  )
}
