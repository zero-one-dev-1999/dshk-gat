import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, LoaderCircle, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { apiFieldErrors, parseApiError } from '@/Api/apiError'
import { APPROVAL_WORKDAYS, EMPLOYEE_DOCUMENT_RULE, NEW_EMPLOYEE_ROLE } from '@/Api/employees/employeeRules'
import type { Employee } from '@/Api/employees/types'
import { useCreateEmployee, useUpdateEmployee } from '@/Api/employees/useEmployees'
import RHFFileField from '@/Components/common/rhf-elements/RHFFileField'
import RHFInput from '@/Components/common/rhf-elements/RHFInput'
import RHFPassword from '@/Components/common/rhf-elements/RHFPassword'
import { Button } from '@/Components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/Components/ui/dialog'
import { errorMessage } from '@/Lib/errorMessage'

import { employeeSchema, validationKey, type EmployeeFormValues } from './employeeSchema'

interface EmployeeFormDialogProps {
  open: boolean
  /** Berilsa — tuzatib qayta yuborish, aks holda yangi xodim */
  employee?: Employee | null
  onClose: () => void
  onSaved?: (employee: Employee) => void
}

export default function EmployeeFormDialog({ open, employee, onClose, onSaved }: EmployeeFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      {/* Sarlavha va tugmalar doim ko'rinadi — faqat o'rtadagi maydonlar aylantiriladi */}
      <DialogContent className="flex max-h-[90svh] flex-col gap-0 p-0 sm:max-w-2xl">
        {/* key: har ochilishda forma xodimning joriy ma'lumotidan qayta boshlanadi */}
        {open && <EmployeeForm key={employee?.id ?? 'new'} employee={employee} onClose={onClose} onSaved={onSaved} />}
      </DialogContent>
    </Dialog>
  )
}

function EmployeeForm({ employee, onClose, onSaved }: Omit<EmployeeFormDialogProps, 'open'>) {
  const { t } = useTranslation()
  const editing = !!employee
  const create = useCreateEmployee()
  const update = useUpdateEmployee(employee?.id ?? '')
  const pending = create.isPending || update.isPending
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema({ editing })),
    defaultValues: {
      fullName: employee?.fullName ?? '',
      position: employee?.position ?? '',
      phone: employee?.phone ?? '',
      email: employee?.email ?? '',
      username: employee?.username ?? '',
      password: '',
      document: null,
    },
  })

  const onSubmit = form.handleSubmit(async ({ document, password, ...fields }) => {
    setFormError(null)
    const input = { ...fields, password: password || undefined, document: document ?? undefined }
    try {
      const saved = editing ? await update.mutateAsync(input) : await create.mutateAsync(input)
      toast.success(t(editing ? 'employees.form.resent' : 'employees.form.created'))
      onClose()
      onSaved?.(saved)
    } catch (error) {
      const fieldErrors = Object.entries(apiFieldErrors(error))
      for (const [field, codes] of fieldErrors) {
        if (field === 'document') form.setError('document', { message: codes[0] })
        else if (field in fields || field === 'password') {
          form.setError(field as keyof EmployeeFormValues, { message: validationKey(codes[0]) })
        }
      }
      if (!fieldErrors.length) setFormError(errorMessage(t, parseApiError(error)))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogHeader className="border-b px-6 pt-6 pb-4 pr-12">
        <DialogTitle>{t(editing ? 'employees.form.editTitle' : 'employees.form.createTitle')}</DialogTitle>
        <DialogDescription>
          {t(editing ? 'employees.form.editText' : 'employees.form.createText', { days: APPROVAL_WORKDAYS })}
        </DialogDescription>
      </DialogHeader>

      <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto px-6 py-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <RHFInput control={form.control} name="fullName" label={t('employees.fields.fullName')} autoFocus />
          </div>
          <RHFInput control={form.control} name="position" label={t('employees.fields.position')} />
          <RHFInput
            control={form.control}
            name="phone"
            type="tel"
            label={t('employees.fields.phone')}
            placeholder="+998 90 123 45 67"
          />
          <div className="sm:col-span-2">
            <RHFInput control={form.control} name="email" type="email" label={t('employees.fields.email')} />
          </div>
          <div className="space-y-1.5">
            <RHFInput
              control={form.control}
              name="username"
              label={t('employees.fields.username')}
              autoComplete="off"
              className="font-mono"
            />
            <p className="text-xs text-muted-foreground">{t('employees.hints.username')}</p>
          </div>
          <div className="space-y-1.5">
            <RHFPassword
              control={form.control}
              name="password"
              label={t(editing ? 'employees.fields.newPassword' : 'employees.fields.password')}
              autoComplete="new-password"
            />
            <p className="text-xs text-muted-foreground">
              {t(editing ? 'employees.hints.passwordKeep' : 'employees.hints.password')}
            </p>
          </div>
        </div>

        <RHFFileField
          control={form.control}
          name="document"
          label={t('employees.fields.document')}
          hint={t('employees.hints.document')}
          rule={EMPLOYEE_DOCUMENT_RULE}
          current={employee?.document}
          keepHint={t('employees.hints.documentKeep')}
        />

        {/* Rolni admin tanlamaydi — bitta rol (rahbar qarori). Shaffoflik uchun ko'rsatiladi */}
        <div className="flex items-start gap-3 rounded-lg border bg-muted/40 p-3">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="text-sm">
            <p className="font-medium">
              {t('employees.fields.role')}: {t(`roles.${NEW_EMPLOYEE_ROLE}`)}
            </p>
            <p className="text-muted-foreground">{t('employees.hints.role')}</p>
          </div>
        </div>
      </div>

      {formError && (
        <p role="alert" className="flex items-start gap-2 border-t px-6 pt-4 text-sm text-destructive">
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          {formError}
        </p>
      )}

      <DialogFooter className="border-t px-6 py-4">
        <Button type="button" variant="ghost" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending && <LoaderCircle className="animate-spin" />}
          {t('employees.form.submit')}
        </Button>
      </DialogFooter>
    </form>
  )
}
