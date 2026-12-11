import { ShieldX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { Button } from '@/Components/ui/button'
import { paths } from '@/Routes/paths'

import EmptyState from './EmptyState'

export default function Forbidden() {
  const { t } = useTranslation()
  return (
    <EmptyState
      icon={ShieldX}
      title={t('errors.forbiddenTitle')}
      description={t('errors.forbiddenHint')}
      action={
        <Button asChild variant="outline">
          <Link to={paths.dashboard}>{t('common.toHome')}</Link>
        </Button>
      }
    />
  )
}
