import { Bot, Check, CircleAlert, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { systemSignals, type CheckMark, type ReviewChecks } from '@/Api/applications/reviewRules'
import { RETURN_REASONS, type Application, type ApplicationFile, type ReturnReason } from '@/Api/applications/types'
import { Button } from '@/Components/ui/button'
import { cn } from '@/Lib/utils'

import CriterionEvidence from './CriterionEvidence'

interface ReviewChecklistProps {
  app: Application
  checks: ReviewChecks
  onChange: (reason: ReturnReason, mark: CheckMark | undefined) => void
  onOpenFile: (file: ApplicationFile) => void
}

/**
 * Nizomning 29-bandi: har bir band — qaytarish sababi. Xodim har birini "mos" yoki "kamchilik" deb belgilaydi.
 * Tizim signali faqat maslahat: fayl borligini tizim biladi, mazmunini — faqat inson.
 */
export default function ReviewChecklist({ app, checks, onChange, onOpenFile }: ReviewChecklistProps) {
  const { t } = useTranslation()
  const signals = systemSignals(app)

  return (
    <ol className="divide-y">
      {RETURN_REASONS.map((reason, i) => {
        const mark = checks[reason]
        const signal = signals[reason]
        // Qayta bosilsa belgi olib tashlanadi — xato bosilganini tuzatish oson bo'lsin
        const set = (m: CheckMark) => onChange(reason, mark === m ? undefined : m)
        return (
          <li key={reason} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start">
            <span
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                mark === 'ok' && 'border-status-published bg-status-published text-white',
                mark === 'issue' && 'border-destructive bg-destructive text-white',
                !mark && 'text-muted-foreground',
              )}
            >
              {mark === 'ok' ? <Check className="size-3.5" /> : mark === 'issue' ? <X className="size-3.5" /> : i + 1}
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-medium">{t(`review.criteria.${reason}.title`)}</p>
              <p className="text-sm text-muted-foreground">{t(`review.criteria.${reason}.text`)}</p>
              {signal && (
                <p
                  className={cn(
                    'flex items-center gap-1.5 pt-1 text-xs',
                    signal.status === 'ok' ? 'text-status-published' : 'text-destructive',
                  )}
                >
                  {signal.status === 'ok' ? <Bot className="size-3.5" /> : <CircleAlert className="size-3.5" />}
                  {signal.status === 'ok'
                    ? t('review.system.ok')
                    : t('review.system.missing', { items: signal.missing.map((m) => t(`missing.${m}`)).join(', ') })}
                </p>
              )}
              <CriterionEvidence app={app} reason={reason} onOpenFile={onOpenFile} />
            </div>
            <div
              className="flex shrink-0 gap-2 pl-9 sm:pl-0"
              role="group"
              aria-label={t(`review.criteria.${reason}.title`)}
            >
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-pressed={mark === 'ok'}
                onClick={() => set('ok')}
                className={cn(
                  mark === 'ok' &&
                    'border-status-published bg-status-published/10 text-status-published hover:bg-status-published/15 hover:text-status-published',
                )}
              >
                <Check />
                {t('review.mark.ok')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-pressed={mark === 'issue'}
                onClick={() => set('issue')}
                className={cn(
                  mark === 'issue' &&
                    'border-destructive bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive',
                )}
              >
                <X />
                {t('review.mark.issue')}
              </Button>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
