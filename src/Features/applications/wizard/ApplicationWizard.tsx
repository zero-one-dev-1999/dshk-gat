import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'

import type { Application } from '@/Api/applications/types'
import PageHeader from '@/Components/common/PageHeader'
import { applicationEditPath } from '@/Routes/paths'

import DeleteDraftButton from '../DeleteDraftButton'
import StatusBadge from '../StatusBadge'
import { clampStep } from './steps'
import StepBoundary from './StepBoundary'
import StepDetails from './StepDetails'
import StepFiles from './StepFiles'
import StepReview from './StepReview'
import WizardStepper from './WizardStepper'

/**
 * 4 qadamli ariza ustasi. 1-qadamda qoralama yaratiladi, keyingi har qadam serverga saqlanadi —
 * foydalanuvchi istalgan payt chiqib, keyin davom ettira oladi. Qadam URL'da (?step=).
 * `app` yo'q — yangi ariza (faqat 1-qadam).
 */
export default function ApplicationWizard({ app }: { app?: Application }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const step = app ? clampStep(params.get('step')) : 1

  const goTo = (n: number) => app && navigate(applicationEditPath(app.id, n), { replace: true })

  return (
    <>
      <PageHeader
        title={app ? t('wizard.editTitle', { number: app.number }) : t('applications.new')}
        description={app ? <StatusBadge status={app.status} /> : t('wizard.newHint')}
        actions={app?.status === 'DRAFT' && <DeleteDraftButton app={app} />}
      />
      <div className="mb-6">
        <WizardStepper current={step} app={app} onSelect={goTo} />
      </div>

      {step === 1 && (
        <StepDetails
          key={app?.id ?? 'new'}
          app={app}
          onSaved={(saved) => {
            if (!app) toast.success(t('wizard.draftCreated', { number: saved.number }))
            navigate(applicationEditPath(saved.id, 2), { replace: true })
          }}
        />
      )}
      {app && step === 2 && <StepFiles app={app} onBack={() => goTo(1)} onNext={() => goTo(3)} />}
      {app && step === 3 && <StepBoundary app={app} onBack={() => goTo(2)} onNext={() => goTo(4)} />}
      {app && step === 4 && <StepReview app={app} onBack={() => goTo(3)} goTo={goTo} />}
    </>
  )
}
