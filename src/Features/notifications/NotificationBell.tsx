import { Bell, BellOff, CheckCheck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { useMarkAllNotificationsRead, useNotifications } from '@/Api/notifications/useNotifications'
import { Button } from '@/Components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/Components/ui/popover'
import { paths } from '@/Routes/paths'

import NotificationItem from './NotificationItem'
import { useOpenNotification } from './useOpenNotification'

/** Sarlavhadagi qo'ng'iroqcha: o'qilmaganlar soni va oxirgi xabarlar; to'liq tarix — alohida sahifada */
export default function NotificationBell() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const { data } = useNotifications({ size: 8 })
  const markAll = useMarkAllNotificationsRead()
  const openNotification = useOpenNotification(() => setOpen(false))
  const unread = data?.unread ?? 0

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={unread ? t('notifications.bellUnread', { n: unread }) : t('header.notifications')}
        >
          <Bell />
          {unread > 0 && (
            <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-semibold text-white">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex max-h-[min(36rem,80svh)] w-96 max-w-[calc(100vw-2rem)] flex-col p-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <p className="text-sm font-semibold">{t('notifications.title')}</p>
          <Button variant="ghost" size="xs" onClick={() => markAll.mutate()} disabled={!unread || markAll.isPending}>
            <CheckCheck />
            {t('notifications.markAllRead')}
          </Button>
        </div>
        <div className="min-h-0 flex-1 divide-y overflow-y-auto">
          {data?.items.length ? (
            data.items.map((n) => <NotificationItem key={n.id} notification={n} onOpen={openNotification} compact />)
          ) : (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-muted-foreground">
              <BellOff className="size-6" />
              {t('notifications.empty')}
            </div>
          )}
        </div>
        <Link
          to={paths.notifications}
          onClick={() => setOpen(false)}
          className="border-t px-4 py-2.5 text-center text-sm font-medium text-primary hover:bg-accent"
        >
          {t('notifications.viewAll')}
        </Link>
      </PopoverContent>
    </Popover>
  )
}
