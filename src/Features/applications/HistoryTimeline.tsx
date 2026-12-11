import { useTranslation } from 'react-i18next'

import type { HistoryEntry } from '@/Api/applications/types'
import { formatDateTime } from '@/Lib/format'
import { cn } from '@/Lib/utils'

import ReturnReasonList from './ReturnReasonList'
import { STATUS_DOT } from './statusStyles'

/** Eng yangisi tepada */
export default function HistoryTimeline({ history }: { history: HistoryEntry[] }) {
  const { t } = useTranslation()
  return (
    <ol className="relative space-y-5 border-l pl-5">
      {[...history].reverse().map((h) => (
        <li key={h.id} className="relative">
          <span
            className={cn(
              'absolute top-1.5 -left-[25px] size-2.5 rounded-full ring-4 ring-card',
              STATUS_DOT[h.toStatus],
            )}
          />
          <p className="text-sm font-medium">{t(`historyActions.${h.action}`)}</p>
          <p className="text-xs text-muted-foreground">
            {h.by.fullName} · {h.by.organizationName}
          </p>
          <p className="text-xs text-muted-foreground">{formatDateTime(h.at)}</p>
          <ReturnReasonList reasons={h.reasons} className="mt-2" />
          {h.comment && <p className="mt-2 rounded-md bg-muted px-3 py-2 text-sm whitespace-pre-line">{h.comment}</p>}
        </li>
      ))}
    </ol>
  )
}
