import { useTranslation } from 'react-i18next'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/Components/ui/alert-dialog'
import { errorMessage } from '@/Lib/errorMessage'
import { useErrorModalStore } from '@/Store/useErrorModalStore'

/** axiosInstance ochadigan global xato oynasi (skipErrorModal bo'lmagan so'rovlar uchun) */
export default function ErrorModal() {
  const { t } = useTranslation()
  const error = useErrorModalStore((s) => s.error)
  const close = useErrorModalStore((s) => s.close)

  return (
    <AlertDialog open={!!error} onOpenChange={(open) => !open && close()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('errors.title')}</AlertDialogTitle>
          <AlertDialogDescription>{error && errorMessage(t, error)}</AlertDialogDescription>
          {error?.status && (
            <p className="text-xs text-muted-foreground">{t('errors.status', { status: error.status })}</p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction onClick={close}>{t('common.close')}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
