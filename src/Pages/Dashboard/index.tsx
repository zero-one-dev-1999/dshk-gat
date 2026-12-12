import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { can } from '@/Api/auth/accessRules'
import { useAccess, useMe } from '@/Api/auth/useAuth'
import PageHeader from '@/Components/common/PageHeader'
import { Badge } from '@/Components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card'
import AnalyticsOverview from '@/Features/analytics/AnalyticsOverview'
import ProcessSteps from '@/Features/process/ProcessSteps'
import CenterQueueStats from '@/Features/review/CenterQueueStats'

import { QUICK_ACTIONS } from './quickActions'

export default function DashboardPage() {
  const { t } = useTranslation()
  // AuthGuard ikkalasi yuklanmaguncha sahifani chizmaydi
  const { data: me } = useMe()
  const { data: access } = useAccess()
  if (!me || !access) return null

  const actions = QUICK_ACTIONS.filter((a) => can(access, a.permission))

  return (
    <>
      <PageHeader
        title={t('dashboard.greeting', { name: me.fullName.split(' ')[0] })}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {me.organization.name}
            {access.roles.map((r) => (
              <Badge key={r} variant="secondary">
                {t(`roles.${r}`)}
              </Badge>
            ))}
          </span>
        }
      />

      <div className="space-y-6">
        <CenterQueueStats />

        <AnalyticsOverview />

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t('dashboard.quickActions')}</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {actions.map((a) => (
              <Link
                key={a.key}
                to={a.path}
                className="group flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <a.icon className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{t(`dashboard.actions.${a.key}.title`)}</p>
                  <p className="truncate text-sm text-muted-foreground">{t(`dashboard.actions.${a.key}.text`)}</p>
                </div>
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>

        <Card>
          <CardHeader>
            <CardTitle>{t('dashboard.process')}</CardTitle>
            <CardDescription>{t('dashboard.processHint')}</CardDescription>
          </CardHeader>
          <CardContent>
            <ProcessSteps highlightRoles={access.roles} />
          </CardContent>
        </Card>
      </div>
    </>
  )
}
