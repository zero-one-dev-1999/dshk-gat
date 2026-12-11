import { useTranslation } from 'react-i18next'

import type { ApplicationStatus } from '@/Api/applications/types'
import { cn } from '@/Lib/utils'

import { STATUS_CLASS, STATUS_DOT } from './statusStyles'

export default function StatusBadge({ status, className }: { status: ApplicationStatus; className?: string }) {
  const { t } = useTranslation()
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        STATUS_CLASS[status],
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', STATUS_DOT[status])} />
      {t(`status.${status}`)}
    </span>
  )
}
