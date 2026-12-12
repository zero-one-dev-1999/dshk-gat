import { MapPinned } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { cn } from '@/Lib/utils'
import { paths } from '@/Routes/paths'

interface BrandProps {
  compact?: boolean
  /** Ilova ichida logo bosh sahifaga olib boradi; kirish sahifasida esa oddiy belgi */
  link?: boolean
  onNavigate?: () => void
}

export default function Brand({ compact = false, link = false, onNavigate }: BrandProps) {
  const { t } = useTranslation()
  const content = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary/20 text-sidebar-primary">
        <MapPinned className="size-5" />
      </span>
      {!compact && <span className="font-semibold tracking-wide text-sidebar-foreground">{t('app.name')}</span>}
    </>
  )
  const className = 'flex items-center gap-3'

  if (!link) return <div className={className}>{content}</div>
  return (
    <Link
      to={paths.dashboard}
      onClick={onNavigate}
      aria-label={t('nav.dashboard')}
      className={cn(
        className,
        'rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sidebar-primary focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar',
      )}
    >
      {content}
    </Link>
  )
}
