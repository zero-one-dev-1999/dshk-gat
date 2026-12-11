import { useTranslation } from 'react-i18next'

import type { OrganizationStatus } from '@/Api/organizations/types'
import { cn } from '@/Lib/utils'

export default function OrganizationStatusBadge({ status }: { status: OrganizationStatus }) {
  const { t } = useTranslation()
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        status === 'ACTIVE'
          ? 'border-status-ready/30 bg-status-ready/12 text-status-ready'
          : 'border-destructive/30 bg-destructive/10 text-destructive',
      )}
    >
      <span className={cn('size-1.5 rounded-full', status === 'ACTIVE' ? 'bg-status-ready' : 'bg-destructive')} />
      {t(`organizations.status.${status}`)}
    </span>
  )
}
