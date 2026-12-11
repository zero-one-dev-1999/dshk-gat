import { CircleAlert, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { apiErrorCode, apiFieldErrors, parseApiError } from '@/Api/apiError'
import { isCommentRequired, isReasonRequired } from '@/Api/applications/applicationRules'
import { RETURN_REASONS, type Application, type ApplicationAction, type ReturnReason } from '@/Api/applications/types'
import { useApplicationAction } from '@/Api/applications/useApplications'
import { Button } from '@/Components/ui/button'
import { Checkbox } from '@/Components/ui/checkbox'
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

import { actionLabelKey, isReturnAction } from './actionLabel'

interface ActionDialogProps {
  app: Application
  action: ApplicationAction | null
  onClose: () => void
  onDone?: (app: Application) => void
  /** Tekshiruv ro'yxatida kamchilik belgilangan bandlar */
  initialReasons?: ReturnReason[]
  /** Masalan, GIS izohi — Markaz uni tashkilotga o'zgartirib uzatishi mumkin */
  initialComment?: string
}

/** Holat amalini tasdiqlash. Qaytarishda sabab majburiy — tashkilot nimani tuzatishni bilishi kerak */
export default function ActionDialog({ action, onClose, ...rest }: ActionDialogProps) {
  return (
    <Dialog open={!!action} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {/* key: har ochilganda forma boshlang'ich qiymatlardan qayta boshlanadi */}
        {action && <ActionForm key={action} action={action} onClose={onClose} {...rest} />}
      </DialogContent>
    </Dialog>
  )
}

function ActionForm({
  app,
  action,
  onClose,
  onDone,
  initialReasons = [],
  initialComment = '',
}: ActionDialogProps & { action: ApplicationAction }) {
  const { t } = useTranslation()
  const [comment, setComment] = useState(initialComment)
  const [reasons, setReasons] = useState<ReturnReason[]>(initialReasons)
  const [error, setError] = useState<string | null>(null)
  const mutation = useApplicationAction(app.id)
  const commentRequired = isCommentRequired(action)
  const reasonsRequired = isReasonRequired(action)
  const label = actionLabelKey(app.status, action)

  const toggleReason = (r: ReturnReason, on: boolean) =>
    setReasons((prev) => RETURN_REASONS.filter((x) => (x === r ? on : prev.includes(x))))

  const confirm = () => {
    if (reasonsRequired && !reasons.length) return setError(t('errors.REASON_REQUIRED'))
    if (commentRequired && !comment.trim()) return setError(t('errors.COMMENT_REQUIRED'))
    mutation.mutate(
      { action, comment: comment.trim() || undefined, reasons: reasonsRequired ? reasons : undefined },
      {
        onSuccess: (updated) => {
          onClose()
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
    <>
      <DialogHeader>
        <DialogTitle>{t(`actions.${label}.title`)}</DialogTitle>
        <DialogDescription>{t(`actions.${label}.text`, { number: app.number })}</DialogDescription>
      </DialogHeader>
      {reasonsRequired && (
        <fieldset className="grid gap-3">
          <legend className="mb-3 text-sm font-medium">
            {t('actions.reasons')}
            <span className="text-destructive">*</span>
          </legend>
          {RETURN_REASONS.map((r) => (
            <div key={r} className="flex items-start gap-3">
              <Checkbox
                id={`reason-${r}`}
                checked={reasons.includes(r)}
                onCheckedChange={(v) => toggleReason(r, v === true)}
                className="mt-0.5"
              />
              <Label htmlFor={`reason-${r}`} className="leading-snug font-normal">
                {t(`returnReasons.${r}`)}
              </Label>
            </div>
          ))}
        </fieldset>
      )}
      <div className="grid gap-2">
        <Label htmlFor="action-comment">
          {t('actions.comment')}
          {commentRequired ? <span className="text-destructive">*</span> : ` (${t('actions.optional')})`}
        </Label>
        <Textarea
          id="action-comment"
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={commentRequired ? t('actions.commentRequiredHint') : undefined}
        />
      </div>
      {error && (
        <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button
          variant={isReturnAction(action) ? 'destructive' : 'default'}
          onClick={confirm}
          disabled={mutation.isPending}
        >
          {mutation.isPending && <LoaderCircle className="animate-spin" />}
          {t(`actions.${label}.confirm`)}
        </Button>
      </DialogFooter>
    </>
  )
}
