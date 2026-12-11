import { useTranslation } from 'react-i18next'

import { PROCESS_STEPS } from './steps'

/** Login panelidagi ixcham ko'rinish: 4 bosqich bir qatorda, kartasiz — sahifa scroll bo'lmasligi uchun */
export default function ProcessTimeline() {
  const { t } = useTranslation()
  return (
    <ol className="grid grid-cols-4 gap-3">
      {PROCESS_STEPS.map((step, index) => (
        <li key={step.key} className="relative">
          {/* Bosqichlarni bog'lovchi chiziq */}
          {index < PROCESS_STEPS.length - 1 && (
            <span className="absolute top-4.5 left-11 h-px w-[calc(100%-2rem)] bg-sidebar-muted/30" />
          )}
          <div className="relative flex size-9 items-center justify-center rounded-full border border-sidebar-primary/40 bg-sidebar text-sidebar-primary">
            <step.icon className="size-4" />
          </div>
          <p className="mt-3 text-sm leading-tight font-medium">{t(`dashboard.steps.${step.key}.title`)}</p>
          <p className="mt-1 text-xs leading-tight text-sidebar-muted">{t(`dashboard.steps.${step.key}.who`)}</p>
        </li>
      ))}
    </ol>
  )
}
