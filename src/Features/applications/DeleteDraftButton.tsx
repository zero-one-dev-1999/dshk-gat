import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'

import { useDeleteApplication } from '@/Api/applications/useApplications'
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
import { paths } from '@/Routes/paths'

/**
 * Hech qachon yuborilmagan qoralamani o'chirish (tasdiqlash oynasi bilan).
 * Ko'rsatish shartini chaqiruvchi tekshiradi; server ham faqat DRAFT ni o'chiradi.
 */
export default function DeleteDraftButton({ app }: { app: { id: string; number: string } }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const remove = useDeleteApplication()

  const onDelete = () =>
    remove.mutate(app.id, {
      onSuccess: () => {
        toast.success(t('applications.deleted', { number: app.number }))
        navigate(paths.applications, { replace: true })
      },
    })

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" className="text-destructive hover:text-destructive" disabled={remove.isPending}>
          <Trash2 />
          {t('applications.delete')}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('applications.deleteTitle')}</AlertDialogTitle>
          <AlertDialogDescription>{t('applications.deleteText', { number: app.number })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onDelete}>
            {t('applications.delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
