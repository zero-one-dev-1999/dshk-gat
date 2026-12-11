import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { Application } from '@/Api/applications/types'
import { cn } from '@/Lib/utils'

import { WIZARD_STEPS } from './steps'

interface WizardStepperProps {
  current: number
  app?: Application
  /** Qoralama yaratilmaguncha (1-qadam) boshqa qadamlarga o'tib bo'lmaydi */
  onSelect?: (step: number) => void
}

export default function WizardStepper({ current, app, onSelect }: WizardStepperProps) {
  const { t } = useTranslation()
  return (
    <ol className="grid grid-cols-4 gap-2">
      {WIZARD_STEPS.map((step, i) => {
        const n = i + 1
        const active = n === current
        const done = !!app && step.done(app)
        const clickable = !!app && !!onSelect && !active
        return (
          <li key={step.key}>
            <button
              type="button"
              disabled={!clickable}
              onClick={() => onSelect?.(n)}
              aria-current={active ? 'step' : undefined}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg border-b-2 px-1 pb-3 text-left transition-colors',
                active ? 'border-primary' : 'border-border',
                clickable && 'hover:border-primary/50',
              )}
            >
              <span
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-full border text-sm font-medium',
                  active && 'border-primary bg-primary text-primary-foreground',
                  !active && done && 'border-status-published bg-status-published/10 text-status-published',
                  !active && !done && 'bg-background text-muted-foreground',
                )}
              >
                {done && !active ? <Check className="size-4" /> : n}
              </span>
              <span className="hidden min-w-0 sm:block">
                <span className={cn('block truncate text-sm font-medium', !active && 'text-muted-foreground')}>
                  {t(`wizard.steps.${step.key}.title`)}
                </span>
                <span className="hidden truncate text-xs text-muted-foreground lg:block">
                  {t(`wizard.steps.${step.key}.hint`)}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
