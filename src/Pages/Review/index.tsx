import { ArrowLeft, Check, ClipboardX, DatabaseZap, ExternalLink, Fingerprint, Layers3, Undo2 } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'

import { canPerform } from '@/Api/applications/applicationRules'
import {
  centerQueuesFor,
  failedReasons,
  reviewDecision,
  type CheckMark,
  type ReviewChecks,
} from '@/Api/applications/reviewRules'
import type { ApplicationAction, ApplicationFile, ReturnReason } from '@/Api/applications/types'
import { useApplication } from '@/Api/applications/useApplications'
import { useAccess, useMe } from '@/Api/auth/useAuth'
import EmptyState from '@/Components/common/EmptyState'
import PageLoader from '@/Components/common/PageLoader'
import { Button } from '@/Components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card'
import ActionDialog from '@/Features/applications/ActionDialog'
import ApplicationSummary from '@/Features/applications/ApplicationSummary'
import DeadlineChip from '@/Features/applications/DeadlineChip'
import FilePreviewDialog from '@/Features/applications/FilePreviewDialog'
import FilesList from '@/Features/applications/FilesList'
import HistoryTimeline from '@/Features/applications/HistoryTimeline'
import StatusBadge from '@/Features/applications/StatusBadge'
import ReviewChecklist from '@/Features/review/ReviewChecklist'
import { clearReviewDraft, loadReviewDraft, saveReviewDraft, type DraftRef } from '@/Features/review/reviewDraft'
import { formatDate, formatDateTime } from '@/Lib/format'
import { cn } from '@/Lib/utils'
import { applicationPath, paths } from '@/Routes/paths'

const BoundaryMap = lazy(() => import('@/Features/map/BoundaryMap'))

interface PendingAction {
  action: ApplicationAction
  reasons?: ReturnReason[]
  comment?: string
}

/**
 * Markaz ish joyi: chapda qaror (tekshiruv ro'yxati / GIS izohi / yuklash), ostida ariza ma'lumotlari va
 * fayllar; o'ngda xarita — xodim chegarani hujjat bilan yonma-yon solishtiradi.
 */
export default function ReviewPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { id } = useParams()
  const { data: app, isPending, isError } = useApplication(id)
  const { data: access } = useAccess()
  const { data: me } = useMe()
  // Belgilar brauzerda saqlanadi (reviewDraft) — sahifadan chiqib qaytganda ham joyida qoladi.
  // State faqat oxirgi o'zgarishni ushlab turadi; boshqa arizaga o'tilsa, saqlangani o'qiladi
  const [marks, setMarks] = useState<{ key?: string; checks: ReviewChecks }>({ checks: {} })
  const [pending, setPending] = useState<PendingAction | null>(null)
  const [preview, setPreview] = useState<ApplicationFile | null>(null)

  if (isPending) return <PageLoader />
  if (isError || !app) {
    return (
      <EmptyState
        icon={ClipboardX}
        title={t('applications.notFound')}
        description={t('applications.notFoundHint')}
        action={
          <Button asChild variant="outline">
            <Link to={paths.review}>{t('review.backToQueue')}</Link>
          </Button>
        }
      />
    )
  }

  const queueLink = `${paths.review}?tab=${app.status}`
  // Boshqa xodim allaqachon qaror qilgan yoki havola eskirgan bo'lishi mumkin
  if (!centerQueuesFor(access).includes(app.status)) {
    return (
      <EmptyState
        icon={ClipboardX}
        title={t('review.notInQueue')}
        description={t('review.notInQueueHint')}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild variant="outline">
              <Link to={paths.review}>{t('review.backToQueue')}</Link>
            </Button>
            <Button asChild>
              <Link to={applicationPath(app.id)}>{t('review.openDetail')}</Link>
            </Button>
          </div>
        }
      />
    )
  }

  const draft: DraftRef = { userId: me?.id ?? '', appId: app.id, version: app.statusChangedAt }
  const draftKey = `${draft.userId}:${draft.appId}:${draft.version}`
  const checks = marks.key === draftKey ? marks.checks : loadReviewDraft(draft)
  const can = (a: ApplicationAction) => canPerform(app.status, a, access)
  const decision = reviewDecision(checks)
  const lastGisReturn = [...app.history].reverse().find((h) => h.action === 'GIS_RETURN')
  const lastGisApprove = [...app.history].reverse().find((h) => h.action === 'GIS_APPROVE')
  const submitted = [...app.history].reverse().find((h) => h.action === 'SUBMIT')

  const setMark = (reason: ReturnReason, mark: CheckMark | undefined) => {
    const next = { ...checks, [reason]: mark }
    saveReviewDraft(draft, next)
    setMarks({ key: draftKey, checks: next })
  }

  const onDone = () => {
    clearReviewDraft(draft)
    toast.success(t('actions.done'))
    navigate(queueLink)
  }

  const returnButton = (initial: Omit<PendingAction, 'action'> = {}) =>
    can('RETURN') && (
      <Button
        variant="outline"
        className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => setPending({ action: 'RETURN', ...initial })}
      >
        <Undo2 />
        {t('actions.RETURN.confirm')}
      </Button>
    )

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2 text-muted-foreground">
        <Link to={queueLink}>
          <ArrowLeft />
          {t('review.backToQueue')}
        </Link>
      </Button>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-semibold">{app.number}</h1>
            <StatusBadge status={app.status} />
            <DeadlineChip app={app} />
          </div>
          <p className="max-w-3xl text-muted-foreground">{app.documentName}</p>
          <p className="text-xs text-muted-foreground">
            {app.organization.name}
            {submitted && ` · ${t('review.submittedAt', { date: formatDate(submitted.at) })}`}
          </p>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to={applicationPath(app.id)}>
            <ExternalLink />
            {t('review.openDetail')}
          </Link>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          {app.status === 'SUBMITTED' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('review.checklist.title')}</CardTitle>
                <CardDescription>{t('review.checklist.hint')}</CardDescription>
              </CardHeader>
              <CardContent>
                <ReviewChecklist app={app} checks={checks} onChange={setMark} onOpenFile={setPreview} />
              </CardContent>
              <CardFooter className="flex-wrap justify-between gap-3 border-t">
                <p
                  className={cn(
                    'text-sm',
                    decision === 'RETURN'
                      ? 'text-destructive'
                      : decision === 'ACCEPT'
                        ? 'text-status-published'
                        : 'text-muted-foreground',
                  )}
                >
                  {decision === 'RETURN'
                    ? t('review.decision.return', { n: failedReasons(checks).length })
                    : decision === 'ACCEPT'
                      ? t('review.decision.accept')
                      : t('review.decision.pending')}
                </p>
                <div className="flex gap-2">
                  {returnButton({ reasons: failedReasons(checks) })}
                  {can('ACCEPT') && (
                    <Button disabled={decision !== 'ACCEPT'} onClick={() => setPending({ action: 'ACCEPT' })}>
                      <Check />
                      {t('actions.ACCEPT.confirm')}
                    </Button>
                  )}
                </div>
              </CardFooter>
            </Card>
          )}

          {app.status === 'GIS_RETURNED' && (
            <Card className="border-status-returned/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Layers3 className="size-4.5 text-status-returned" />
                  {t('review.gisRemarks')}
                </CardTitle>
                {lastGisReturn && (
                  <CardDescription>
                    {lastGisReturn.by.fullName} · {formatDateTime(lastGisReturn.at)}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="rounded-md bg-status-returned/10 px-4 py-3 text-sm whitespace-pre-line">
                  {lastGisReturn?.comment}
                </p>
                <p className="text-sm text-muted-foreground">{t('review.gisHint')}</p>
              </CardContent>
              <CardFooter className="justify-end gap-2 border-t">
                {returnButton({ comment: lastGisReturn?.comment ?? undefined })}
                {can('ACCEPT') && (
                  <Button onClick={() => setPending({ action: 'ACCEPT' })}>
                    <Layers3 />
                    {t('actions.RESEND.confirm')}
                  </Button>
                )}
              </CardFooter>
            </Card>
          )}

          {app.status === 'APPROVED' && (
            <Card className="border-status-ready/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <DatabaseZap className="size-4.5 text-status-ready" />
                  {t('review.publishTitle')}
                </CardTitle>
                {lastGisApprove && (
                  <CardDescription>
                    {t('review.approvedBy', {
                      who: lastGisApprove.by.fullName,
                      date: formatDateTime(lastGisApprove.at),
                    })}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p className="text-muted-foreground">{t('review.publishHint')}</p>
                {app.documentId && (
                  <p className="flex items-center gap-2">
                    <Fingerprint className="size-4 text-primary" />
                    {t('applications.documentIdAssigned')}{' '}
                    <span className="font-mono font-semibold">{app.documentId}</span>
                  </p>
                )}
              </CardContent>
              <CardFooter className="justify-end border-t">
                {can('PUBLISH') && (
                  <Button onClick={() => setPending({ action: 'PUBLISH' })}>
                    <DatabaseZap />
                    {t('actions.PUBLISH.confirm')}
                  </Button>
                )}
              </CardFooter>
            </Card>
          )}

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
              <CardTitle className="text-base">{t('wizard.steps.files.title')}</CardTitle>
              <CardDescription>{t('review.filesHint')}</CardDescription>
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

        {/* Xarita sahifa aylantirilganda ham ko'rinib tursin — chegara hujjat bilan yonma-yon solishtiriladi */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('wizard.steps.boundary.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              {app.boundary ? (
                <Suspense fallback={<PageLoader />}>
                  {/* Ekran balandligiga moslanadi: sarlavha (4rem) + sahifa va karta chekinishlari */}
                  <BoundaryMap value={app.boundary} className="h-96 lg:h-[calc(100svh-13rem)] lg:min-h-96" />
                </Suspense>
              ) : (
                <p className="text-sm text-muted-foreground">{t('missing.BOUNDARY')}</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ActionDialog
        app={app}
        action={pending?.action ?? null}
        initialReasons={pending?.reasons}
        initialComment={pending?.comment}
        onClose={() => setPending(null)}
        onDone={onDone}
      />
      <FilePreviewDialog applicationId={app.id} file={preview} onClose={() => setPreview(null)} />
    </>
  )
}
