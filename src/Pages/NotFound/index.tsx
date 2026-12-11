import { MapPinOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import EmptyState from '@/Components/common/EmptyState'
import { Button } from '@/Components/ui/button'
import { paths } from '@/Routes/paths'

export default function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <EmptyState
        icon={MapPinOff}
        title={t('errors.notFoundTitle')}
        description={t('errors.notFoundHint')}
        action={
          <Button asChild>
            <Link to={paths.dashboard}>{t('common.toHome')}</Link>
          </Button>
        }
      />
    </div>
  )
}
