import { MapPinned } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function Brand({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary/20 text-sidebar-primary">
        <MapPinned className="size-5" />
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <p className="font-semibold tracking-wide text-sidebar-foreground">{t('app.name')}</p>
          <p className="truncate text-xs text-sidebar-muted">{t('app.fullName')}</p>
        </div>
      )}
    </div>
  )
}
