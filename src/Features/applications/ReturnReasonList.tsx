import { useTranslation } from 'react-i18next'

import type { ReturnReason } from '@/Api/applications/types'
import { cn } from '@/Lib/utils'

/** Markaz qaytarish sabablari (Nizomning 29-bandi) — tashkilot nimani tuzatishni bir qarashda ko'rsin */
export default function ReturnReasonList({ reasons, className }: { reasons?: ReturnReason[]; className?: string }) {
  const { t } = useTranslation()
  if (!reasons?.length) return null
  return (
    <ul className={cn('flex flex-wrap gap-1.5', className)}>
      {reasons.map((r) => (
        <li
          key={r}
          className="rounded-md border border-status-returned/40 bg-status-returned/10 px-2 py-0.5 text-xs font-medium text-status-returned"
        >
          {t(`returnReasons.${r}`)}
        </li>
      ))}
    </ul>
  )
}
