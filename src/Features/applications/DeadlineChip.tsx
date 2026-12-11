import { Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { ApplicationListItem } from '@/Api/applications/types'
import { formatDate } from '@/Lib/format'
import { cn } from '@/Lib/utils'

import { currentDeadline } from '@/Api/applications/deadlineRules'

type Props = { app: Pick<ApplicationListItem, 'status' | 'approvedAt' | 'statusChangedAt'>; className?: string }

export default function DeadlineChip({ app, className }: Props) {
  const { t } = useTranslation()
  const info = currentDeadline(app)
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
