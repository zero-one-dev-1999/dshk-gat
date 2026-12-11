import { Inbox } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'

import { centerQueuesFor } from '@/Api/applications/reviewRules'
import { useApplications, useApplicationStats } from '@/Api/applications/useApplications'
import { useAccess } from '@/Api/auth/useAuth'
import EmptyState from '@/Components/common/EmptyState'
import PageHeader from '@/Components/common/PageHeader'
import { Badge } from '@/Components/ui/badge'
import { Card } from '@/Components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/Components/ui/tabs'
import DeadlineChip from '@/Features/applications/DeadlineChip'
import { useLookups } from '@/Features/applications/useLookups'
import TableSkeleton from '@/Features/references/TableSkeleton'
import { formatDate } from '@/Lib/format'
import { cn } from '@/Lib/utils'
import { reviewPath } from '@/Routes/paths'

/** Navbat kichik (kuniga o'nlab ariza) — sahifalash o'rniga hammasi bir ro'yxatda */
const QUEUE_SIZE = 100

export default function ReviewQueuePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data: access } = useAccess()
  const { documentTypeName, soatoName } = useLookups()
  const queues = centerQueuesFor(access)

  // Tab URL'da: ariza ko'rib chiqilgach shu tabga qaytiladi, havolani ulashsa ham o'sha tab ochiladi
  const [params, setParams] = useSearchParams()
  const tab = queues.find((s) => s === params.get('tab')) ?? queues[0]

  const { data: stats } = useApplicationStats()
  const { data, isPending, isFetching } = useApplications({ status: tab, sort: 'waiting', size: QUEUE_SIZE })

  return (
    <>
      <PageHeader title={t('review.title')} description={t('review.subtitle')} />

      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })} className="mb-4">
        <TabsList>
          {queues.map((s) => {
            const count = stats?.byStatus[s] ?? 0
            const overdue = stats?.overdueByStatus[s] ?? 0
            return (
              <TabsTrigger key={s} value={s} className="gap-2">
                {t(`review.tabs.${s}`)}
                {count > 0 && (
                  <span
                    className={cn(
                      'min-w-5 rounded-full px-1.5 text-xs leading-5 font-semibold',
                      overdue ? 'bg-destructive text-white' : 'bg-primary/10 text-primary',
                    )}
                    title={overdue ? t('review.overdueCount', { n: overdue }) : undefined}
                  >
                    {count}
                  </span>
                )}
              </TabsTrigger>
            )
          })}
        </TabsList>
      </Tabs>

      {isPending ? (
        <Card className="py-0">
          <TableSkeleton rows={5} />
        </Card>
      ) : !data?.items.length ? (
        <EmptyState icon={Inbox} title={t(`review.empty.${tab}`)} description={t('review.emptyHint')} />
      ) : (
        <Card className="gap-0 py-0">
          <Table className={isFetching ? 'opacity-60 transition-opacity' : undefined}>
            <TableHeader>
              <TableRow>
                <TableHead className="w-36">{t('applications.number')}</TableHead>
                <TableHead>{t('applications.document')}</TableHead>
                <TableHead className="hidden lg:table-cell">{t('applications.fields.soatoCode')}</TableHead>
                <TableHead className="hidden md:table-cell">{t('review.waitingSince')}</TableHead>
                <TableHead>{t('applications.deadline')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((a) => (
                <TableRow key={a.id} className="cursor-pointer" onClick={() => navigate(reviewPath(a.id))}>
                  <TableCell className="align-top">
                    <Link
                      to={reviewPath(a.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="font-mono text-sm font-medium hover:underline"
                    >
                      {a.number}
                    </Link>
                    {a.documentId && <p className="mt-1 font-mono text-xs text-primary">{a.documentId}</p>}
                  </TableCell>
                  <TableCell className="max-w-md align-top whitespace-normal">
                    <p className="line-clamp-2 font-medium">{a.documentName}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="outline" className="font-mono" title={documentTypeName(a.documentTypeCode)}>
                        {a.documentTypeCode}
                      </Badge>
                      <span>{a.organization.name}</span>
                    </p>
                  </TableCell>
                  <TableCell className="hidden align-top whitespace-normal lg:table-cell">
                    {soatoName(a.soatoCode)}
                  </TableCell>
                  <TableCell className="hidden align-top text-sm text-muted-foreground md:table-cell">
                    {formatDate(a.statusChangedAt)}
                  </TableCell>
                  <TableCell className="align-top">
                    <DeadlineChip app={a} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </>
  )
}
