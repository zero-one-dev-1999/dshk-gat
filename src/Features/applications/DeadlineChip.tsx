import { Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { ApplicationListItem } from '@/Api/applications/types'
import { formatDate } from '@/Lib/format'
import { cn } from '@/Lib/utils'

import { currentDeadline, type DeadlineInfo } from '@/Api/applications/deadlineRules'

/** Ariza berilsa muddat undan hisoblanadi; boshqa jarayonlar (xodim tasdig'i) tayyor `info` beradi */
type Props = (
  | { app: Pick<ApplicationListItem, 'status' | 'approvedAt' | 'statusChangedAt'>; info?: never }
  | { info: DeadlineInfo | null; app?: never }
) & { className?: string }

export default function DeadlineChip({ app, info: given, className }: Props) {
  const { t } = useTranslation()
  const info = app ? currentDeadline(app) : given
  if (!info) return <span className="text-muted-foreground">—</span>

  const { daysLeft } = info
  const tone = daysLeft < 0 ? 'text-destructive' : daysLeft <= 1 ? 'text-status-returned' : 'text-muted-foreground'
  const label =
    daysLeft < 0
      ? t('deadline.overdue', { count: -daysLeft })
      : daysLeft === 0
        ? t('deadline.today')
        : t('deadline.left', { count: daysLeft })

  return (
    <span
      className={cn('inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap', tone, className)}
      title={formatDate(info.due)}
    >
      <Clock className="size-3.5" />
      {label}
    </span>
  )
}
