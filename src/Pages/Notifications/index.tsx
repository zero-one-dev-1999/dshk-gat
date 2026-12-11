import { BellOff, CheckCheck, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'

import { useMarkAllNotificationsRead, useNotifications } from '@/Api/notifications/useNotifications'
import EmptyState from '@/Components/common/EmptyState'
import PageHeader from '@/Components/common/PageHeader'
import { Button } from '@/Components/ui/button'
import { Card } from '@/Components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/Components/ui/tabs'
import TableSkeleton from '@/Features/references/TableSkeleton'
import NotificationItem from '@/Features/notifications/NotificationItem'
import { groupByDay } from '@/Features/notifications/notificationView'
import { useOpenNotification } from '@/Features/notifications/useOpenNotification'
import { formatDate } from '@/Lib/format'

const PAGE = 20

export default function NotificationsPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const unreadOnly = params.get('tab') === 'unread'
  const [size, setSize] = useState(PAGE)
  const { data, isPending, isFetching } = useNotifications({ unread: unreadOnly || undefined, size })
  const markAll = useMarkAllNotificationsRead()
  const openNotification = useOpenNotification()
  const unread = data?.unread ?? 0

  return (
    <>
      <PageHeader
        title={t('notifications.title')}
        description={t('notifications.subtitle')}
        actions={
          <Button variant="outline" onClick={() => markAll.mutate()} disabled={!unread || markAll.isPending}>
            <CheckCheck />
            {t('notifications.markAllRead')}
          </Button>
        }
      />

      <Tabs
        value={unreadOnly ? 'unread' : 'all'}
        onValueChange={(v) => {
          setSize(PAGE)
          setParams(v === 'unread' ? { tab: 'unread' } : {}, { replace: true })
        }}
        className="mb-4"
      >
        <TabsList>
          <TabsTrigger value="all">{t('notifications.tabs.all')}</TabsTrigger>
          <TabsTrigger value="unread" className="gap-2">
            {t('notifications.tabs.unread')}
            {unread > 0 && (
              <span className="min-w-5 rounded-full bg-primary px-1.5 text-xs leading-5 font-semibold text-primary-foreground">
                {unread}
              </span>
            )}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {isPending ? (
        <Card className="py-0">
          <TableSkeleton rows={6} />
        </Card>
      ) : !data?.items.length ? (
        <EmptyState
          icon={BellOff}
          title={t(unreadOnly ? 'notifications.emptyUnread' : 'notifications.empty')}
          description={t('notifications.emptyHint')}
        />
      ) : (
        <div className="grid gap-6">
          {groupByDay(data.items).map((g) => (
            <section key={g.date} className="grid gap-2">
              <h2 className="text-sm font-medium text-muted-foreground">
                {g.day === 'earlier' ? formatDate(g.date) : t(`notifications.days.${g.day}`)}
              </h2>
              <Card className="gap-0 divide-y overflow-hidden py-0">
                {g.items.map((n) => (
                  <NotificationItem key={n.id} notification={n} onOpen={openNotification} />
                ))}
              </Card>
            </section>
          ))}
          {data.items.length < data.total && (
            <Button
              variant="outline"
              className="justify-self-center"
              onClick={() => setSize((s) => s + PAGE)}
              disabled={isFetching}
            >
              {isFetching && <LoaderCircle className="animate-spin" />}
              {t('notifications.more', { n: data.total - data.items.length })}
            </Button>
          )}
        </div>
      )}
    </>
  )
}
