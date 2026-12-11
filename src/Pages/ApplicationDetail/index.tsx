import {
  ArrowLeft,
  ClipboardCheck,
  FileX2,
  Fingerprint,
  MessageSquareWarning,
  Pencil,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'

import { availableActions, canEdit, currentHolder } from '@/Api/applications/applicationRules'
import { centerQueuesFor } from '@/Api/applications/reviewRules'
import { missingForSubmit } from '@/Api/applications/submissionRules'
import type { ApplicationAction } from '@/Api/applications/types'
import { useApplication, useDeleteApplication } from '@/Api/applications/useApplications'
import { useAccess, useMe } from '@/Api/auth/useAuth'
import EmptyState from '@/Components/common/EmptyState'
import PageLoader from '@/Components/common/PageLoader'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/Components/ui/alert-dialog'
import { Button } from '@/Components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card'
import ActionDialog from '@/Features/applications/ActionDialog'
import { actionLabelKey, isReturnAction } from '@/Features/applications/actionLabel'
import ApplicationSummary from '@/Features/applications/ApplicationSummary'
import DeadlineChip from '@/Features/applications/DeadlineChip'
import FilesList from '@/Features/applications/FilesList'
import HistoryTimeline from '@/Features/applications/HistoryTimeline'
import ReturnReasonList from '@/Features/applications/ReturnReasonList'
import StatusBadge from '@/Features/applications/StatusBadge'
import { formatDate } from '@/Lib/format'
import { applicationEditPath, paths, reviewPath } from '@/Routes/paths'

const BoundaryMap = lazy(() => import('@/Features/map/BoundaryMap'))

export default function ApplicationDetailPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { id } = useParams()
  const { data: app, isPending, isError } = useApplication(id)
  const { data: me } = useMe()
  const { data: access } = useAccess()
  const remove = useDeleteApplication()
  const [action, setAction] = useState<ApplicationAction | null>(null)

  if (isPending) return <PageLoader />
  if (isError || !app || !me) {
    return (
      <EmptyState
        icon={FileX2}
        title={t('applications.notFound')}
        description={t('applications.notFoundHint')}
        action={
          <Button asChild variant="outline">
            <Link to={paths.applications}>{t('applications.backToList')}</Link>
          </Button>
        }
      />
    )
  }

  const ref = { status: app.status, organizationId: app.organization.id }
  const editable = canEdit(ref, me.organization.id, access)
  // Markaz amallari ko'rib chiqish sahifasida (tekshiruv ro'yxati bilan), yuborish — ustaning 4-qadamida.
  // Bu yerda faqat qolganlari (hozircha GIS amallari)
  const inMyQueue = centerQueuesFor(access).includes(app.status)
  const actions = inMyQueue ? [] : availableActions(app.status, access).filter((a) => a !== 'SUBMIT')
  const holder = currentHolder(app.status)
  const lastReturn = [...app.history].reverse().find((h) => h.action === 'RETURN' || h.action === 'GIS_RETURN')
  const showReturn = lastReturn && (app.status === 'RETURNED' || app.status === 'GIS_RETURNED')
  const missingCount = missingForSubmit(app).length
  const lastBlock = app.status === 'BLOCKED' ? [...app.history].reverse().find((h) => h.action === 'BLOCK') : undefined

  const onDelete = () =>
    remove.mutate(app.id, {
      onSuccess: () => {
        toast.success(t('applications.deleted', { number: app.number }))
        navigate(paths.applications, { replace: true })
      },
    })

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2 text-muted-foreground">
        <Link to={paths.applications}>
          <ArrowLeft />
          {t('applications.backToList')}
        </Link>
      </Button>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-semibold">{app.number}</h1>
            <StatusBadge status={app.status} />
            <DeadlineChip app={app} />
          </div>
          <p className="max-w-3xl text-muted-foreground">{app.documentName || t('applications.untitled')}</p>
          {holder && <p className="text-xs text-muted-foreground">{t(`holder.${holder}`)}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {editable && app.status === 'DRAFT' && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" className="text-destructive hover:text-destructive">
                  <Trash2 />
                  {t('applications.delete')}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t('applications.deleteTitle')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t('applications.deleteText', { number: app.number })}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                  <AlertDialogAction onClick={onDelete}>{t('applications.delete')}</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          {editable && (
            <Button asChild variant={missingCount ? 'default' : 'outline'}>
              <Link to={applicationEditPath(app.id, missingCount ? 1 : 4)}>
                <Pencil />
                {missingCount ? t('applications.continue') : t('applications.editAndSubmit')}
              </Link>
            </Button>
          )}
          {inMyQueue && (
            <Button asChild>
              <Link to={reviewPath(app.id)}>
                <ClipboardCheck />
                {t('review.open')}
              </Link>
            </Button>
          )}
          {actions.map((a) => (
            <Button key={a} variant={isReturnAction(a) ? 'outline' : 'default'} onClick={() => setAction(a)}>
              {t(`actions.${actionLabelKey(app.status, a)}.confirm`)}
            </Button>
          ))}
        </div>
      </div>

      {showReturn && (
        <div className="mb-6 flex gap-3 rounded-lg border border-status-returned/40 bg-status-returned/10 p-4">
          <MessageSquareWarning className="mt-0.5 size-5 shrink-0 text-status-returned" />
          <div className="space-y-1 text-sm">
            <p className="font-medium">
              {t('applications.returnReason', { who: lastReturn.by.fullName, org: lastReturn.by.organizationName })}
            </p>
            <ReturnReasonList reasons={lastReturn.reasons} className="py-1" />
            <p className="whitespace-pre-line">{lastReturn.comment}</p>
          </div>
        </div>
      )}

      {lastBlock && (
        <div className="mb-6 flex gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-destructive" />
          <div className="space-y-1 text-sm">
            <p className="font-medium">
              {t('applications.blockedBanner', { date: formatDate(lastBlock.at), who: lastBlock.by.fullName })}
            </p>
            <p className="whitespace-pre-line">{lastBlock.comment}</p>
            {app.statusBeforeBlock && (
              <p className="text-muted-foreground">
                {t('applications.blockedResume', { status: t(`status.${app.statusBeforeBlock}`) })}
              </p>
            )}
          </div>
        </div>
      )}

      {app.documentId && (
        <div className="mb-6 flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
          <Fingerprint className="size-5 shrink-0 text-primary" />
          <p className="text-sm">
            {t('applications.documentIdAssigned')} <span className="font-mono font-semibold">{app.documentId}</span>
          </p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('wizard.steps.details.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              <ApplicationSummary app={app} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('wizard.steps.boundary.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              {app.boundary ? (
                <Suspense fallback={<PageLoader />}>
                  <BoundaryMap value={app.boundary} className="h-96" />
                </Suspense>
              ) : (
                <p className="text-sm text-muted-foreground">{t('missing.BOUNDARY')}</p>
              )}
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('wizard.steps.files.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              <FilesList app={app} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('applications.history')}</CardTitle>
            </CardHeader>
            <CardContent>
              <HistoryTimeline history={app.history} />
            </CardContent>
          </Card>
        </div>
      </div>

      <ActionDialog
        app={app}
        action={action}
        onClose={() => setAction(null)}
        onDone={() => toast.success(t('actions.done'))}
      />
    </>
  )
}
