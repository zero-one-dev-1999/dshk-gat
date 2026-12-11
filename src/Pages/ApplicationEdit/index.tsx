import { FileX2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useParams } from 'react-router'

import { canEdit } from '@/Api/applications/applicationRules'
import { useApplication } from '@/Api/applications/useApplications'
import { useAccess, useMe } from '@/Api/auth/useAuth'
import EmptyState from '@/Components/common/EmptyState'
import PageLoader from '@/Components/common/PageLoader'
import { Button } from '@/Components/ui/button'
import ApplicationWizard from '@/Features/applications/wizard/ApplicationWizard'
import { applicationPath, paths } from '@/Routes/paths'

export default function ApplicationEditPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const { data: app, isPending, isError } = useApplication(id)
  const { data: me } = useMe()
  const { data: access } = useAccess()

  if (isPending) return <PageLoader />
  if (isError || !app || !me)
    return (
      <EmptyState
        icon={FileX2}
        title={t('applications.notFound')}
        action={
          <Button asChild variant="outline">
            <Link to={paths.applications}>{t('applications.backToList')}</Link>
          </Button>
        }
      />
    )
  // Yuborilgan ariza tahrirlanmaydi — o'qish sahifasiga
  if (!canEdit({ status: app.status, organizationId: app.organization.id }, me.organization.id, access)) {
    return <Navigate to={applicationPath(app.id)} replace />
  }
  return <ApplicationWizard app={app} />
}
