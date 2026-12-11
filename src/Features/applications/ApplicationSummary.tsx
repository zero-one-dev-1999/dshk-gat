import { useTranslation } from 'react-i18next'

import type { Application } from '@/Api/applications/types'
import { formatDate, formatNumber } from '@/Lib/format'

import { useLookups } from './useLookups'

export default function ApplicationSummary({ app }: { app: Application }) {
  const { t } = useTranslation()
  const { documentTypeName, soatoName } = useLookups()
  const rows: [string, string][] = [
    [t('applications.fields.documentName'), app.documentName],
    [
      t('applications.fields.documentTypeCode'),
      app.documentTypeCode && `${app.documentTypeCode} — ${documentTypeName(app.documentTypeCode)}`,
    ],
    [t('applications.fields.soatoCode'), app.soatoCode && `${soatoName(app.soatoCode)} (${app.soatoCode})`],
    [t('applications.fields.approvedAt'), app.approvedAt && formatDate(app.approvedAt)],
    [t('applications.fields.decisionNumber'), app.decisionNumber],
    [t('boundary.area'), app.boundaryAreaHa !== null ? `${formatNumber(app.boundaryAreaHa)} ${t('boundary.ha')}` : ''],
    [t('applications.organization'), app.organization.name],
    [t('applications.createdBy'), `${app.createdBy.fullName} · ${formatDate(app.createdAt)}`],
  ]
  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {rows.map(([label, value], i) => (
        <div key={label} className={i === 0 ? 'sm:col-span-2' : undefined}>
          <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
          <dd className="mt-1 text-sm">{value || <span className="text-muted-foreground">—</span>}</dd>
        </div>
      ))}
    </dl>
  )
}
