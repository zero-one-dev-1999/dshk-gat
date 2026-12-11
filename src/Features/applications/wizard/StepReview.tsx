import { CircleAlert, CircleCheck, Send, TriangleAlert } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'

import { missingForSubmit, submissionDeadline, type MissingItem } from '@/Api/applications/submissionRules'
import type { Application, ApplicationAction } from '@/Api/applications/types'
import PageLoader from '@/Components/common/PageLoader'
import { Button } from '@/Components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card'
import { formatDate } from '@/Lib/format'
import { applicationPath } from '@/Routes/paths'

import ActionDialog from '../ActionDialog'
import ApplicationSummary from '../ApplicationSummary'
import FilesList from '../FilesList'

const BoundaryMap = lazy(() => import('@/Features/map/BoundaryMap'))

/** Yetishmagan band → uni tuzatish mumkin bo'lgan qadam */
const STEP_OF: Record<MissingItem, number> = {
  DOCUMENT_NAME: 1,
  DOCUMENT_TYPE: 1,
  SOATO: 1,
  APPROVED_AT: 1,
  DECISION_NUMBER: 1,
  FILE_MAIN_DRAWING: 2,
  FILE_EXPLANATORY_NOTE: 2,
  FILE_APPROVAL_DOCUMENT: 2,
  BOUNDARY: 3,
}

interface StepReviewProps {
  app: Application
  onBack: () => void
  goTo: (step: number) => void
}

export default function StepReview({ app, onBack, goTo }: StepReviewProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [action, setAction] = useState<ApplicationAction | null>(null)
  const missing = missingForSubmit(app)
  const deadline = submissionDeadline(app.approvedAt)
  const late = !!deadline && deadline < new Date(new Date().toDateString())

  return (
    <div className="space-y-4">
      {missing.length ? (
        <Card className="border-status-returned/40 bg-status-returned/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CircleAlert className="size-5 text-status-returned" />
              {t('wizard.review.missingTitle', { count: missing.length })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2 sm:grid-cols-2">
              {missing.map((m) => (
                <li
                  key={m}
                  className="flex items-center justify-between gap-2 rounded-md bg-background px-3 py-2 text-sm"
                >
                  {t(`missing.${m}`)}
                  <Button variant="link" size="xs" onClick={() => goTo(STEP_OF[m])}>
                    {t('wizard.review.fix')}
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : (
        <p className="flex items-center gap-2 rounded-lg border border-status-published/40 bg-status-published/5 px-4 py-3 text-sm">
          <CircleCheck className="size-5 shrink-0 text-status-published" />
          {t('wizard.review.ready')}
        </p>
      )}

      {late && (
        <p className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
          <TriangleAlert className="size-5 shrink-0 text-destructive" />
          {t('wizard.review.late', { date: formatDate(deadline) })}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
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
          </CardHeader>
          <CardContent>
            <FilesList app={app} />
          </CardContent>
        </Card>
      </div>

      {app.boundary && (
        <Card className="gap-4">
          <CardHeader>
            <CardTitle className="text-base">{t('wizard.steps.boundary.title')}</CardTitle>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<PageLoader />}>
              <BoundaryMap value={app.boundary} className="h-72" />
            </Suspense>
          </CardContent>
        </Card>
      )}

      <Card className="py-0">
        <CardFooter className="justify-between py-4">
          <Button variant="ghost" onClick={onBack}>
            {t('wizard.back')}
          </Button>
          <Button disabled={missing.length > 0} onClick={() => setAction('SUBMIT')}>
            <Send />
            {t('actions.SUBMIT.confirm')}
          </Button>
        </CardFooter>
      </Card>

      <ActionDialog
        app={app}
        action={action}
        onClose={() => setAction(null)}
        onDone={(updated) => {
          toast.success(t('wizard.review.submitted', { number: updated.number }))
          navigate(applicationPath(updated.id), { replace: true })
        }}
      />
    </div>
  )
}
