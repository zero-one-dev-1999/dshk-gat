import { CircleAlert, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { parseApiError } from '@/Api/apiError'
import type { Organization } from '@/Api/organizations/types'
import { useBlockOrganization } from '@/Api/organizations/useOrganizations'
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

interface BlockOrganizationDialogProps {
  organization: Organization
  open: boolean
  onClose: () => void
  onDone: (organization: Organization) => void
}

/**
 * Bloklash — sabab majburiy, oqibatlari oldindan aytiladi (xodimlar kira olmaydi, arizalar to'xtaydi).
 * Blokdan chiqarish — tasdiqlash yetarli.
 */
export default function BlockOrganizationDialog({ organization, open, onClose, onDone }: BlockOrganizationDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        {open && <BlockForm organization={organization} onClose={onClose} onDone={onDone} />}
      </DialogContent>
    </Dialog>
  )
}

function BlockForm({ organization, onClose, onDone }: Omit<BlockOrganizationDialogProps, 'open'>) {
  const { t } = useTranslation()
  const blocking = organization.status === 'ACTIVE'
  const mutation = useBlockOrganization(organization.id)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const prefix = blocking ? 'organizations.block' : 'organizations.unblock'

  const confirm = () => {
    if (blocking && !reason.trim()) return setError(t('errors.COMMENT_REQUIRED'))
    mutation.mutate(blocking ? reason.trim() : null, {
      onSuccess: (updated) => {
        toast.success(t(`${prefix}.done`))
        onClose()
        onDone(updated)
      },
      onError: (e) => setError(errorMessage(t, parseApiError(e))),
    })
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t(`${prefix}.title`)}</DialogTitle>
        <DialogDescription>{organization.name}</DialogDescription>
      </DialogHeader>
      <ul className="grid list-disc gap-1 pl-5 text-sm text-muted-foreground">
        {(['employees', 'applications'] as const).map((k) => (
          <li key={k}>{t(`${prefix}.effects.${k}`)}</li>
        ))}
      </ul>
      {blocking && (
        <div className="grid gap-2">
          <Label htmlFor="block-reason">
            {t('organizations.block.reason')}
            <span className="text-destructive">*</span>
          </Label>
          <Textarea
            id="block-reason"
            rows={3}
            autoFocus
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t('organizations.block.reasonHint')}
          />
        </div>
      )}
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
        <Button variant={blocking ? 'destructive' : 'default'} onClick={confirm} disabled={mutation.isPending}>
          {mutation.isPending && <LoaderCircle className="animate-spin" />}
          {t(`${prefix}.confirm`)}
        </Button>
      </DialogFooter>
    </>
  )
}
