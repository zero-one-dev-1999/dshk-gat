import { Check, CircleAlert, Eye, FileText, LoaderCircle, Pencil, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { parseApiError } from '@/Api/apiError'
import { canAny } from '@/Api/auth/accessRules'
import { useAccess, useMe } from '@/Api/auth/useAuth'
import { downloadEmployeeDocumentFn } from '@/Api/employees/employeesService'
import { canDecide, employeeDeadline, isEmployeeEditable } from '@/Api/employees/employeeRules'
import type { Employee } from '@/Api/employees/types'
import { useEmployeeDecision, useEmployeeDocumentContent } from '@/Api/employees/useEmployees'
import BlobPreviewDialog from '@/Components/common/BlobPreviewDialog'
import { Alert, AlertDescription, AlertTitle } from '@/Components/ui/alert'
import { Button } from '@/Components/ui/button'
import { Label } from '@/Components/ui/label'
import { Separator } from '@/Components/ui/separator'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/Components/ui/sheet'
import { Textarea } from '@/Components/ui/textarea'
import DeadlineChip from '@/Features/applications/DeadlineChip'
import { errorMessage } from '@/Lib/errorMessage'
import { formatBytes, formatDateTime, saveBlob } from '@/Lib/format'

import EmployeeStatusBadge from './EmployeeStatusBadge'

interface EmployeeSheetProps {
  employee: Employee | null
  onClose: () => void
  onEdit: (employee: Employee) => void
  /** Qarordan keyin panel yangi holatni ko'rsatsin */
  onChanged: (employee: Employee) => void
}

export default function EmployeeSheet({ employee, onClose, onEdit, onChanged }: EmployeeSheetProps) {
  return (
    <Sheet open={!!employee} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
        {employee && <EmployeeDetails key={employee.id} employee={employee} onEdit={onEdit} onChanged={onChanged} />}
      </SheetContent>
    </Sheet>
  )
}

function EmployeeDetails({
  employee: e,
  onEdit,
  onChanged,
}: Omit<EmployeeSheetProps, 'onClose'> & { employee: Employee }) {
  const { t } = useTranslation()
  const { data: access } = useAccess()
  const { data: me } = useMe()
  const approver = canAny(access, ['EMPLOYEE_APPROVE'])
  const manager = canAny(access, ['EMPLOYEE_MANAGE']) && me?.organization.id === e.organization.id
  const [previewOpen, setPreviewOpen] = useState(false)

  return (
    <>
      <SheetHeader className="border-b pr-10">
        <SheetTitle className="text-lg">{e.fullName}</SheetTitle>
        <SheetDescription>{e.position}</SheetDescription>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <EmployeeStatusBadge status={e.status} />
          {e.status === 'PENDING' && <DeadlineChip info={employeeDeadline(e)} />}
        </div>
      </SheetHeader>

      <div className="grid gap-5 p-4">
        {e.status === 'REJECTED' && e.rejectReason && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>{t('employees.detail.rejectReason')}</AlertTitle>
            <AlertDescription>{e.rejectReason}</AlertDescription>
          </Alert>
        )}
        {e.status === 'PENDING' && !approver && (
          <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">{t('employees.detail.pendingNote')}</p>
        )}

        <dl className="grid gap-3 text-sm">
          <Row label={t('employees.columns.organization')}>{e.organization.name}</Row>
          <Row label={t('employees.fields.username')}>
            <span className="font-mono">{e.username}</span>
          </Row>
          <Row label={t('employees.fields.phone')}>{e.phone}</Row>
          <Row label={t('employees.fields.email')}>{e.email}</Row>
          <Row label={t('employees.fields.role')}>{e.roles.map((r) => t(`roles.${r}`)).join(', ')}</Row>
        </dl>

        <div className="grid gap-2">
          <p className="text-sm font-medium">{t('employees.fields.document')}</p>
          {e.document ? (
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="flex items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:border-primary hover:bg-accent"
            >
              <FileText className="size-5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{e.document.name}</span>
                <span className="text-xs text-muted-foreground">{formatBytes(e.document.size)}</span>
              </span>
              <Eye className="size-4 text-muted-foreground" />
              <span className="sr-only">{t('files.preview')}</span>
            </button>
          ) : (
            <p className="text-sm text-muted-foreground">{t('employees.detail.noDocument')}</p>
          )}
        </div>

        <Separator />

        <dl className="grid gap-3 text-sm">
          <Row label={t('employees.detail.submitted')}>
            {formatDateTime(e.submittedAt)}
            {e.submittedBy && <span className="text-muted-foreground"> · {e.submittedBy.fullName}</span>}
          </Row>
          {e.decidedAt && (
            <Row label={t('employees.detail.decided')}>
              {formatDateTime(e.decidedAt)}
              {e.decidedBy && <span className="text-muted-foreground"> · {e.decidedBy.fullName}</span>}
            </Row>
          )}
        </dl>
      </div>

      {approver && canDecide(e.status) && <DecisionPanel employee={e} onChanged={onChanged} />}
      {manager && isEmployeeEditable(e.status) && (
        <SheetFooter className="border-t">
          <Button onClick={() => onEdit(e)}>
            <Pencil />
            {t('employees.detail.edit')}
          </Button>
        </SheetFooter>
      )}

      {e.document && <DocumentPreview employee={e} open={previewOpen} onClose={() => setPreviewOpen(false)} />}
    </>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  )
}

/** Tasdiqlash bir bosishda; rad etish — sabab yozilgach (tashkilot nimani tuzatishni bilishi kerak) */
function DecisionPanel({ employee, onChanged }: { employee: Employee; onChanged: (e: Employee) => void }) {
  const { t } = useTranslation()
  const decision = useEmployeeDecision(employee.id)
  const [rejecting, setRejecting] = useState(false)
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)

  const decide = (kind: 'APPROVE' | 'REJECT') => {
    if (kind === 'REJECT' && !comment.trim()) return setError(t('errors.COMMENT_REQUIRED'))
    setError(null)
    decision.mutate(
      { decision: kind, comment: kind === 'REJECT' ? comment.trim() : undefined },
      {
        onSuccess: (updated) => {
          toast.success(t(kind === 'APPROVE' ? 'employees.decision.approved' : 'employees.decision.rejected'))
          onChanged(updated)
        },
        onError: (err) => setError(errorMessage(t, parseApiError(err))),
      },
    )
  }

  return (
    <SheetFooter className="gap-3 border-t">
      {rejecting && (
        <div className="grid gap-2">
          <Label htmlFor="reject-comment">
            {t('employees.decision.reasonLabel')}
            <span className="text-destructive">*</span>
          </Label>
          <Textarea
            id="reject-comment"
            rows={3}
            autoFocus
            value={comment}
            onChange={(ev) => setComment(ev.target.value)}
            placeholder={t('employees.decision.reasonHint')}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
      {rejecting ? (
        <div className="flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => setRejecting(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="destructive"
            className="flex-1"
            onClick={() => decide('REJECT')}
            disabled={decision.isPending}
          >
            {decision.isPending && <LoaderCircle className="animate-spin" />}
            {t('employees.decision.confirmReject')}
          </Button>
        </div>
      ) : (
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => setRejecting(true)}>
            <X />
            {t('employees.decision.reject')}
          </Button>
          <Button className="flex-1" onClick={() => decide('APPROVE')} disabled={decision.isPending}>
            {decision.isPending ? <LoaderCircle className="animate-spin" /> : <Check />}
            {t('employees.decision.approve')}
          </Button>
        </div>
      )}
    </SheetFooter>
  )
}

function DocumentPreview({ employee, open, onClose }: { employee: Employee; open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const doc = employee.document!
  // Faqat ochilganda yuklanadi; versiya — hujjat almashtirilsa eski kesh ishlatilmasin
  const { data, isPending, isError } = useEmployeeDocumentContent(open ? employee.id : undefined, doc.uploadedAt)
  const [downloading, setDownloading] = useState(false)

  const download = async () => {
    setDownloading(true)
    try {
      saveBlob(await downloadEmployeeDocumentFn(employee.id), doc.name)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <BlobPreviewDialog
      open={open}
      title={doc.name}
      description={`${t('employees.fields.document')} · ${formatBytes(doc.size)}`}
      content={data}
      isPending={isPending}
      isError={isError}
      onClose={onClose}
      onDownload={download}
      downloading={downloading}
    />
  )
}
