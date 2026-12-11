import { TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import EmptyState from '@/Components/common/EmptyState'
import { Button } from '@/Components/ui/button'

/**
 * Marshrut ichidagi render xatosi, chunk yuklanmay qolishi yoki /me yuklanmasligi.
 * Yangi deploy'dan keyin eski chunk topilmasa, sahifani yangilash yetarli.
 */
export default function RouteError() {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <EmptyState
        icon={TriangleAlert}
        title={t('errors.boundaryTitle')}
        description={t('errors.boundaryHint')}
        action={<Button onClick={() => location.reload()}>{t('common.retry')}</Button>}
      />
    </div>
  )
}
