import { FileText } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { CRITERION_EVIDENCE, type EvidenceField } from '@/Api/applications/reviewRules'
import type { Application, ApplicationFile, ReturnReason } from '@/Api/applications/types'
import { Button } from '@/Components/ui/button'
import { useLookups } from '@/Features/applications/useLookups'
import { formatDate, formatNumber } from '@/Lib/format'

interface CriterionEvidenceProps {
  app: Application
  reason: ReturnReason
  onOpenFile: (file: ApplicationFile) => void
}

/** Band yonida — nima bilan nima solishtiriladi: arizadagi qiymatlar va ularni tasdiqlaydigan fayllar */
export default function CriterionEvidence({ app, reason, onOpenFile }: CriterionEvidenceProps) {
  const { t } = useTranslation()
  const { documentTypeName, soatoName } = useLookups()
  const { fields, files } = CRITERION_EVIDENCE[reason]
  if (!fields.length && !files.length) return null

  const field = (f: EvidenceField): [string, string] => {
    switch (f) {
      case 'documentTypeCode':
        return [
          t('applications.fields.documentTypeCode'),
          `${app.documentTypeCode} — ${documentTypeName(app.documentTypeCode)}`,
        ]
      case 'soatoCode':
        return [t('applications.fields.soatoCode'), `${soatoName(app.soatoCode)} (${app.soatoCode})`]
      case 'approvedAt':
        return [t('applications.fields.approvedAt'), app.approvedAt && formatDate(app.approvedAt)]
      case 'area':
        return [
          t('boundary.area'),
          app.boundaryAreaHa === null ? '' : `${formatNumber(app.boundaryAreaHa)} ${t('boundary.ha')}`,
        ]
      default:
        return [t(`applications.fields.${f}`), app[f]]
    }
  }

  return (
    <div className="mt-2 space-y-2 rounded-md bg-muted/60 p-3">
      {fields.length > 0 && (
        <dl className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
          {fields.map((f) => {
            const [label, value] = field(f)
            return (
              <div key={f} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium break-words">{value || '—'}</dd>
              </div>
            )
          })}
        </dl>
      )}
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {files.map((kind) => {
            const file = app.files.find((x) => x.kind === kind)
            return (
              <Button
                key={kind}
                type="button"
                size="sm"
                variant="outline"
                className="bg-card"
                disabled={!file}
                onClick={() => file && onOpenFile(file)}
              >
                <FileText />
                {t(`fileKinds.${kind}`)}
                {!file && ` — ${t('wizard.files.missing')}`}
              </Button>
            )
          })}
        </div>
      )}
    </div>
  )
}
