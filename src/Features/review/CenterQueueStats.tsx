import { AlarmClock, ClipboardCheck, DatabaseZap, Layers3, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { centerQueuesFor } from '@/Api/applications/reviewRules'
import type { ApplicationStatus } from '@/Api/applications/types'
import { useApplicationStats } from '@/Api/applications/useApplications'
import { useAccess } from '@/Api/auth/useAuth'
import { Skeleton } from '@/Components/ui/skeleton'
import { cn } from '@/Lib/utils'
import { paths } from '@/Routes/paths'

const QUEUE_ICON: Partial<Record<ApplicationStatus, LucideIcon>> = {
  SUBMITTED: ClipboardCheck,
  GIS_RETURNED: Layers3,
  APPROVED: DatabaseZap,
}

/** Markaz xodimi kirishi bilan nima qilish kerakligini ko'rsin: har navbatda nechta ariza, nechtasi kechikkan */
export default function CenterQueueStats() {
  const { t } = useTranslation()
  const { data: access } = useAccess()
  const queues = centerQueuesFor(access)
  const { data: stats } = useApplicationStats(queues.length > 0)
  if (!queues.length) return null

  const overdue = stats ? queues.reduce((sum, s) => sum + stats.overdueByStatus[s], 0) : 0
  // Kechikkan ariza qaysi navbatda bo'lsa, o'sha tab ochiladi
  const overdueTab = stats && queues.find((s) => stats.overdueByStatus[s] > 0)

  const cards = [
    ...queues.map((s) => ({
      key: s,
      label: t(`review.tabs.${s}`),
      value: stats?.byStatus[s],
      icon: QUEUE_ICON[s] ?? ClipboardCheck,
      to: `${paths.review}?tab=${s}`,
      alert: false,
    })),
    {
      key: 'overdue',
      label: t('review.overdue'),
      value: stats && overdue,
      icon: AlarmClock,
      to: overdueTab ? `${paths.review}?tab=${overdueTab}` : paths.review,
      alert: overdue > 0,
    },
  ]

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{t('review.dashboardTitle')}</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <Link
            key={c.key}
            to={c.to}
            className={cn(
              'flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-primary',
              'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              c.alert && 'border-destructive/40 bg-destructive/5',
            )}
          >
            <div
              className={cn(
                'flex size-10 shrink-0 items-center justify-center rounded-lg',
                c.alert ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary',
              )}
            >
              <c.icon className="size-5" />
            </div>
            <div className="min-w-0">
              {c.value === undefined ? (
                <Skeleton className="h-7 w-8" />
              ) : (
                <p className={cn('text-2xl font-semibold tabular-nums', c.alert && 'text-destructive')}>{c.value}</p>
              )}
              <p className="truncate text-sm text-muted-foreground">{c.label}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
