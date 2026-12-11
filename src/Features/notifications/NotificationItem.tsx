import {
  AlarmClock,
  Ban,
  BadgeCheck,
  CircleCheck,
  CornerUpLeft,
  DatabaseZap,
  FileInput,
  Layers3,
  LockOpen,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserX,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { Notification, NotificationType } from '@/Api/notifications/types'
import { formatDate } from '@/Lib/format'
import { cn } from '@/Lib/utils'

/** Rang ma'nosi: yaxshi yangilik — yashil, e'tibor talab qiladi — sariq, kechikish/rad — qizil, oddiy — ko'k */
const LOOK: Record<NotificationType, { icon: LucideIcon; tone: string }> = {
  APPLICATION_SUBMITTED: { icon: FileInput, tone: 'bg-primary/10 text-primary' },
  APPLICATION_GIS_RETURNED: { icon: CornerUpLeft, tone: 'bg-status-returned/12 text-status-returned' },
  APPLICATION_GIS_APPROVED: { icon: BadgeCheck, tone: 'bg-status-ready/12 text-status-ready' },
  EMPLOYEE_SUBMITTED: { icon: UserPlus, tone: 'bg-primary/10 text-primary' },
  APPLICATION_IN_GIS: { icon: Layers3, tone: 'bg-status-gis/12 text-status-gis' },
  APPLICATION_ACCEPTED: { icon: CircleCheck, tone: 'bg-status-ready/12 text-status-ready' },
  APPLICATION_RETURNED: { icon: CornerUpLeft, tone: 'bg-status-returned/12 text-status-returned' },
  APPLICATION_PUBLISHED: { icon: DatabaseZap, tone: 'bg-status-published/12 text-status-published' },
  EMPLOYEE_APPROVED: { icon: UserCheck, tone: 'bg-status-ready/12 text-status-ready' },
  EMPLOYEE_REJECTED: { icon: UserX, tone: 'bg-destructive/10 text-destructive' },
  ORGANIZATION_UNBLOCKED: { icon: LockOpen, tone: 'bg-status-ready/12 text-status-ready' },
  ADMIN_ASSIGNED: { icon: ShieldCheck, tone: 'bg-primary/10 text-primary' },
  DEADLINE_SOON: { icon: AlarmClock, tone: 'bg-status-returned/12 text-status-returned' },
  DEADLINE_OVERDUE: { icon: Ban, tone: 'bg-destructive/10 text-destructive' },
}

interface NotificationItemProps {
  notification: Notification
  onOpen: (notification: Notification) => void
  /** Qo'ng'iroqcha ro'yxatida matn bitta qatorga qisqaradi */
  compact?: boolean
}

export default function NotificationItem({ notification: n, onOpen, compact }: NotificationItemProps) {
  const { t } = useTranslation()
  const { icon: Icon, tone } = LOOK[n.type]
  const unread = !n.readAt
  // Muddat xabarida bosqich nomi tarjima qilinadi — server faqat holat kodini beradi
  const params = {
    ...n.params,
    stage: n.params.status ? t(`status.${n.params.status}`) : '',
  }
  // Sahifada kun sarlavhasi bor — faqat soat; qo'ng'iroqcha ro'yxatida bugungisidan boshqasiga sana
  const at = new Date(n.at)
  const time =
    compact && at.toDateString() !== new Date().toDateString()
      ? formatDate(at)
      : at.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })

  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      className={cn(
        'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-accent',
        unread && 'bg-primary/[0.04]',
      )}
    >
      <span className={cn('mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full', tone)}>
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('block text-sm', unread ? 'font-semibold' : 'font-medium')}>
          {t(`notifications.types.${n.type}.title`, params)}
        </span>
        <span className={cn('block text-sm text-muted-foreground', compact ? 'line-clamp-2' : 'whitespace-pre-line')}>
          {t(`notifications.types.${n.type}.text`, params)}
        </span>
        {n.params.comment && !compact && (
          <span className="mt-1 block rounded-md bg-muted px-2.5 py-1.5 text-sm whitespace-pre-line">
            {n.params.comment}
          </span>
        )}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1.5">
        <span className="text-xs text-muted-foreground tabular-nums">{time}</span>
        {unread && <span className="size-2 rounded-full bg-primary" aria-label={t('notifications.unread')} />}
      </span>
    </button>
  )
}
