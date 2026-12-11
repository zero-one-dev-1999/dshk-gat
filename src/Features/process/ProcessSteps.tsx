import { Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { Role } from '@/Api/auth/types'
import { Badge } from '@/Components/ui/badge'
import { cn } from '@/Lib/utils'

import { PROCESS_STEPS } from './steps'

interface ProcessStepsProps {
  /** Shu rollar ishtirok etadigan bosqichlar ajratib ko'rsatiladi */
  highlightRoles?: Role[]
}

export default function ProcessSteps({ highlightRoles = [] }: ProcessStepsProps) {
  const { t } = useTranslation()

  return (
    <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {PROCESS_STEPS.map((step, index) => {
        const mine = step.roles.some((r) => highlightRoles.includes(r))
        return (
          <li
            key={step.key}
            className={cn(
              'relative flex gap-3 rounded-lg border bg-card p-4',
              mine && 'border-primary ring-1 ring-primary',
            )}
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <step.icon className="size-4.5" />
            </div>
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                {index + 1}. {t(`dashboard.steps.${step.key}.who`)}
              </p>
              <p className="font-semibold">{t(`dashboard.steps.${step.key}.title`)}</p>
              <p className="text-sm text-muted-foreground">{t(`dashboard.steps.${step.key}.text`)}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="size-3.5" />
                  {t('dashboard.deadline', { days: step.deadlineDays })}
                </span>
                {mine && <Badge>{t('dashboard.yourStep')}</Badge>}
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
