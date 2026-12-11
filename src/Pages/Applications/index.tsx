import { ChevronLeft, ChevronRight, FilePlus2, FileText, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'

import { APPLICATION_STATUSES, type ApplicationStatus } from '@/Api/applications/types'
import { useApplications } from '@/Api/applications/useApplications'
import EmptyState from '@/Components/common/EmptyState'
import PageHeader from '@/Components/common/PageHeader'
import { Badge } from '@/Components/ui/badge'
import { Button } from '@/Components/ui/button'
import { Card } from '@/Components/ui/card'
import { Input } from '@/Components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table'
import DeadlineChip from '@/Features/applications/DeadlineChip'
import StatusBadge from '@/Features/applications/StatusBadge'
import { useLookups } from '@/Features/applications/useLookups'
import TableSkeleton from '@/Features/references/TableSkeleton'
import { useCan } from '@/Hooks/useCan'
import { formatDate } from '@/Lib/format'
import { applicationPath, paths } from '@/Routes/paths'

const PAGE_SIZE = 10
const ALL = 'all'

export default function ApplicationsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const canCreate = useCan('APPLICATION_CREATE')
  const seesAllOrgs = useCan('APPLICATION_READ_ALL')
  const { documentTypeName, soatoName } = useLookups()

  // Filtrlar URL'da: orqaga tugmasi va havola ulashish ishlaydi
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const statusParam = params.get('status')
  const status = APPLICATION_STATUSES.find((s) => s === statusParam)
  const page = Math.max(1, Number(params.get('page')) || 1)

  const [search, setSearch] = useState(q)
  const update = (patch: Record<string, string | null>) =>
    setParams(
      (p) => {
        for (const [k, v] of Object.entries(patch)) {
          if (v) p.set(k, v)
          else p.delete(k)
        }
        if (!('page' in patch)) p.delete('page')
        return p
      },
      { replace: true },
    )

  // Har harfda so'rov ketmasin
  useEffect(() => {
    if (search === q) return
    const id = setTimeout(() => update({ q: search.trim() || null }), 300)
    return () => clearTimeout(id)
  })

  const { data, isPending, isFetching } = useApplications({ q: q || undefined, status, page, size: PAGE_SIZE })
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1
  const filtered = !!q || !!status

  const newButton = canCreate && (
    <Button asChild>
      <Link to={paths.applicationNew}>
        <FilePlus2 />
        {t('applications.new')}
      </Link>
    </Button>
  )

  return (
    <>
      <PageHeader title={t('applications.title')} description={t('applications.subtitle')} actions={newButton} />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('applications.searchPlaceholder')}
            className="pl-9"
          />
        </div>
        <Select value={status ?? ALL} onValueChange={(v) => update({ status: v === ALL ? null : v })}>
          <SelectTrigger className="w-60">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('applications.allStatuses')}</SelectItem>
            {APPLICATION_STATUSES.map((s: ApplicationStatus) => (
              <SelectItem key={s} value={s}>
                {t(`status.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {data && (
          <span className="ml-auto text-sm text-muted-foreground">
            {t('applications.total', { count: data.total })}
          </span>
        )}
      </div>

      {isPending ? (
        <Card className="py-0">
          <TableSkeleton rows={6} />
        </Card>
      ) : !data?.items.length ? (
        <EmptyState
          icon={FileText}
          title={filtered ? t('common.noData') : t('applications.emptyTitle')}
          description={filtered ? t('applications.emptyFiltered') : t('applications.emptyHint')}
          action={!filtered && newButton}
        />
      ) : (
        <Card className="gap-0 py-0">
          <Table className={isFetching ? 'opacity-60 transition-opacity' : undefined}>
            <TableHeader>
              <TableRow>
                <TableHead className="w-36">{t('applications.number')}</TableHead>
                <TableHead>{t('applications.document')}</TableHead>
                <TableHead className="hidden lg:table-cell">{t('applications.fields.soatoCode')}</TableHead>
                <TableHead>{t('applications.status')}</TableHead>
                <TableHead className="hidden md:table-cell">{t('applications.deadline')}</TableHead>
                <TableHead className="hidden xl:table-cell">{t('applications.updatedAt')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((a) => (
                <TableRow key={a.id} className="cursor-pointer" onClick={() => navigate(applicationPath(a.id))}>
                  <TableCell className="align-top">
                    <Link
                      to={applicationPath(a.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="font-mono text-sm font-medium hover:underline"
                    >
                      {a.number}
                    </Link>
                    {a.documentId && <p className="mt-1 font-mono text-xs text-primary">{a.documentId}</p>}
                  </TableCell>
                  <TableCell className="max-w-md align-top whitespace-normal">
                    <p className="line-clamp-2 font-medium">{a.documentName || t('applications.untitled')}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {a.documentTypeCode && (
                        <Badge variant="outline" className="font-mono" title={documentTypeName(a.documentTypeCode)}>
                          {a.documentTypeCode}
                        </Badge>
                      )}
                      {seesAllOrgs && <span>{a.organization.name}</span>}
                    </p>
                  </TableCell>
                  <TableCell className="hidden align-top whitespace-normal lg:table-cell">
                    {a.soatoCode ? soatoName(a.soatoCode) : '—'}
                  </TableCell>
                  <TableCell className="align-top">
                    <StatusBadge status={a.status} />
                  </TableCell>
                  <TableCell className="hidden align-top md:table-cell">
                    <DeadlineChip app={a} />
                  </TableCell>
                  <TableCell className="hidden align-top text-sm text-muted-foreground xl:table-cell">
                    {formatDate(a.updatedAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {pages > 1 && (
            <div className="flex items-center justify-end gap-2 border-t px-4 py-3">
              <span className="mr-2 text-sm text-muted-foreground">
                {page} / {pages}
              </span>
              <Button
                variant="outline"
                size="icon-sm"
                disabled={page <= 1}
                onClick={() => update({ page: String(page - 1) })}
                aria-label="‹"
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                disabled={page >= pages}
                onClick={() => update({ page: String(page + 1) })}
                aria-label="›"
              >
                <ChevronRight />
              </Button>
            </div>
          )}
        </Card>
      )}
    </>
  )
}
