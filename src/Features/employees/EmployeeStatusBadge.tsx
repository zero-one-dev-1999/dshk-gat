import { useTranslation } from 'react-i18next'

import type { EmployeeStatus } from '@/Api/employees/types'
import { cn } from '@/Lib/utils'

/** Ariza holatlari bilan bir xil ranglar: kutmoqda — Markaz, faol — tayyor, rad etilgan — qaytarilgan */
const TONE: Record<EmployeeStatus, { badge: string; dot: string }> = {
  PENDING: { badge: 'bg-status-center/12 text-status-center border-status-center/30', dot: 'bg-status-center' },
  ACTIVE: { badge: 'bg-status-ready/12 text-status-ready border-status-ready/30', dot: 'bg-status-ready' },
  DEACTIVATED: { badge: 'bg-muted text-muted-foreground border-border', dot: 'bg-muted-foreground' },
  REJECTED: {
    badge: 'bg-status-returned/12 text-status-returned border-status-returned/30',
    dot: 'bg-status-returned',
  },
}

export default function EmployeeStatusBadge({ status, className }: { status: EmployeeStatus; className?: string }) {
  const { t } = useTranslation()
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE[status].badge,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', TONE[status].dot)} />
      {t(`employees.status.${status}`)}
    </span>
  )
}
