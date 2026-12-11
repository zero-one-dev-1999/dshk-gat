import { ListFilter } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/Components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/Components/ui/popover'
import { cn } from '@/Lib/utils'

interface FilterPopoverProps {
  /** Nechta xususiyat bo'yicha filtrlangan — tugmadagi belgida ko'rsatiladi */
  activeCount: number
  onReset: () => void
  children: ReactNode
}

/**
 * Qo'shimcha filtrlar bitta tugma ortida: sahifa tepasi toza qoladi, faol filtrlar soni esa doim ko'rinadi.
 * Qiymat tanlanishi bilan qo'llanadi — "Qo'llash" tugmasi yo'q.
 */
export default function FilterPopover({ activeCount, onReset, children }: FilterPopoverProps) {
  const { t } = useTranslation()
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn('relative', activeCount > 0 && 'border-primary text-primary')}
          aria-label={activeCount ? t('filters.titleActive', { n: activeCount }) : t('filters.title')}
        >
          <ListFilter />
          <span className="hidden sm:inline">{t('filters.title')}</span>
          {activeCount > 0 && (
            <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {activeCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-semibold">{t('filters.title')}</p>
          <Button variant="ghost" size="xs" onClick={onReset} disabled={!activeCount}>
            {t('filters.reset')}
          </Button>
        </div>
        <div className="grid gap-4 p-4">{children}</div>
      </PopoverContent>
    </Popover>
  )
}
