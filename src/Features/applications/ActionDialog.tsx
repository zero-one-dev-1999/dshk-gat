import { CircleAlert, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { apiErrorCode, apiFieldErrors, parseApiError } from '@/Api/apiError'
import { isCommentRequired } from '@/Api/applications/applicationRules'
import type { Application, ApplicationAction } from '@/Api/applications/types'
import { useApplicationAction } from '@/Api/applications/useApplications'
import { Button } from '@/Components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/Components/ui/dialog'
import { Label } from '@/Components/ui/label'
import { Textarea } from '@/Components/ui/textarea'
import { errorMessage } from '@/Lib/errorMessage'

interface ActionDialogProps {
  app: Application
  action: ApplicationAction | null
  onClose: () => void
  onDone?: (app: Application) => void
}

/** Holat amalini tasdiqlash. Qaytarishda sabab majburiy — tashkilot nimani tuzatishni bilishi kerak */
export default function ActionDialog({ app, action, onClose, onDone }: ActionDialogProps) {
  const { t } = useTranslation()
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)
  const mutation = useApplicationAction(app.id)
  const required = !!action && isCommentRequired(action)

  const close = () => {
    setComment('')
    setError(null)
    onClose()
  }

  const confirm = () => {
    if (!action) return
    if (required && !comment.trim()) return setError(t('errors.COMMENT_REQUIRED'))
    mutation.mutate(
      { action, comment: comment.trim() || undefined },
      {
        onSuccess: (updated) => {
          close()
          onDone?.(updated)
        },
        onError: (e) => {
          const missing = apiFieldErrors(e).missing
          setError(
            apiErrorCode(e) === 'SUBMIT_INCOMPLETE' && missing
              ? `${t('errors.SUBMIT_INCOMPLETE')}: ${missing.map((m) => t(`missing.${m}`)).join(', ')}`
              : errorMessage(t, parseApiError(e)),
          )
        },
      },
    )
  }

  return (
    <Dialog open={!!action} onOpenChange={(open) => !open && close()}>
      <DialogContent>
        {action && (
          <>
            <DialogHeader>
              <DialogTitle>{t(`actions.${action}.title`)}</DialogTitle>
              <DialogDescription>{t(`actions.${action}.text`, { number: app.number })}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="action-comment">
                {t('actions.comment')}
                {required ? <span className="text-destructive">*</span> : ` (${t('actions.optional')})`}
              </Label>
              <Textarea
                id="action-comment"
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={required ? t('actions.commentRequiredHint') : undefined}
              />
            </div>
            {error && (
              <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
                <CircleAlert className="mt-0.5 size-4 shrink-0" />
                {error}
              </p>
            )}
            <DialogFooter>
              <Button variant="ghost" onClick={close}>
                {t('common.cancel')}
              </Button>
              <Button
                variant={action === 'RETURN' || action === 'GIS_RETURN' ? 'destructive' : 'default'}
                onClick={confirm}
                disabled={mutation.isPending}
              >
                {mutation.isPending && <LoaderCircle className="animate-spin" />}
                {t(`actions.${action}.confirm`)}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
