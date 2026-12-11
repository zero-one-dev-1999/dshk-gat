import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, LoaderCircle, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useController, useForm, useWatch, type Path } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { apiFieldErrors, parseApiError } from '@/Api/apiError'
import { EMPLOYEE_DOCUMENT_RULE } from '@/Api/employees/employeeRules'
import { useEmployees } from '@/Api/employees/useEmployees'
import type { Organization } from '@/Api/organizations/types'
import { useReplaceOrganizationAdmin } from '@/Api/organizations/useOrganizations'
import RHFFileField from '@/Components/common/rhf-elements/RHFFileField'
import SearchSelect from '@/Components/common/SearchSelect'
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
import { Tabs, TabsList, TabsTrigger } from '@/Components/ui/tabs'
import { validationKey } from '@/Features/employees/employeeSchema'
import { errorMessage } from '@/Lib/errorMessage'

import AdminFields from './AdminFields'
import { emptyAdmin, replaceAdminSchema, type ReplaceAdminValues } from './organizationSchema'

interface ReplaceAdminDialogProps {
  organization: Organization
  open: boolean
  onClose: () => void
  onDone: (organization: Organization) => void
}

/**
 * Tashkilot xati asosida admin almashtirish (rahbar qarori): xatda ko'rsatilgan shaxs tashkilotning faol
 * xodimi bo'lsa — o'sha xodim, aks holda yangi akkaunt. Eski admin akkaunti o'chiriladi.
 */
export default function ReplaceAdminDialog({ organization, open, onClose, onDone }: ReplaceAdminDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="flex max-h-[90svh] flex-col gap-0 p-0 sm:max-w-2xl">
        {open && <ReplaceAdminForm organization={organization} onClose={onClose} onDone={onDone} />}
      </DialogContent>
    </Dialog>
  )
}

function ReplaceAdminForm({ organization, onClose, onDone }: Omit<ReplaceAdminDialogProps, 'open'>) {
  const { t } = useTranslation()
  const mutation = useReplaceOrganizationAdmin(organization.id)
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<ReplaceAdminValues>({
    resolver: zodResolver(replaceAdminSchema),
    defaultValues: { mode: 'EXISTING', employeeId: '', admin: emptyAdmin, letter: null },
  })
  const mode = useWatch({ control: form.control, name: 'mode' })
  const employeeField = useController({ control: form.control, name: 'employeeId' })

  // Admin bo'la oladiganlar — tashkilotning faol oddiy xodimlari
  const { data: employees, isPending } = useEmployees({ organizationId: organization.id, status: 'ACTIVE' })
  const candidates = (employees ?? []).filter((e) => !e.roles.includes('ORG_ADMIN'))

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null)
    const letter = values.letter!
    try {
      const saved = await mutation.mutateAsync(
        values.mode === 'EXISTING'
          ? { mode: 'EXISTING', employeeId: values.employeeId, letter }
          : { mode: 'NEW', ...values.admin, letter },
      )
      toast.success(t('organizations.replaceAdmin.done'))
      onClose()
      onDone(saved)
    } catch (error) {
      const fieldErrors = Object.entries(apiFieldErrors(error))
      for (const [field, codes] of fieldErrors) {
        // Yangi shaxs maydonlari serverdan prefikssiz keladi
        const path = field in emptyAdmin ? `admin.${field}` : field
        const message = field === 'letter' ? codes[0] : validationKey(codes[0])
        form.setError(path as Path<ReplaceAdminValues>, { message })
      }
      if (!fieldErrors.length || apiFieldErrors(error).employeeId) {
        setFormError(errorMessage(t, parseApiError(error)))
      }
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogHeader className="border-b px-6 pt-6 pr-12 pb-4">
        <DialogTitle>{t('organizations.replaceAdmin.title')}</DialogTitle>
        <DialogDescription>{organization.name}</DialogDescription>
      </DialogHeader>

      <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto px-6 py-5">
        {organization.admin && (
          <p className="flex items-start gap-2 rounded-lg border border-status-returned/40 bg-status-returned/10 p-3 text-sm">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-status-returned" />
            {t('organizations.replaceAdmin.warning', { name: organization.admin.fullName })}
          </p>
        )}

        <RHFFileField
          control={form.control}
          name="letter"
          label={t('organizations.replaceAdmin.letter')}
          hint={t('employees.hints.document')}
          rule={EMPLOYEE_DOCUMENT_RULE}
        />

        <div className="grid gap-3">
          <Label>{t('organizations.replaceAdmin.newAdmin')}</Label>
          <Tabs
            value={mode}
            onValueChange={(v) => form.setValue('mode', v as ReplaceAdminValues['mode'], { shouldValidate: false })}
          >
            <TabsList>
              <TabsTrigger value="EXISTING">{t('organizations.replaceAdmin.modeExisting')}</TabsTrigger>
              <TabsTrigger value="NEW">{t('organizations.replaceAdmin.modeNew')}</TabsTrigger>
            </TabsList>
          </Tabs>

          {mode === 'EXISTING' ? (
            <div className="grid gap-2">
              <SearchSelect
                id="field-employeeId"
                value={employeeField.field.value || null}
                onChange={(v) => employeeField.field.onChange(v ?? '')}
                options={candidates.map((e) => ({ value: e.id, label: `${e.fullName} — ${e.position}` }))}
                loading={isPending}
                placeholder={t('organizations.replaceAdmin.chooseEmployee')}
                searchPlaceholder={t('employees.searchPlaceholder')}
                emptyText={t('organizations.replaceAdmin.noCandidates')}
              />
              {employeeField.fieldState.error && (
                <p role="alert" className="text-sm text-destructive">
                  {t(employeeField.fieldState.error.message ?? '')}
                </p>
              )}
              <p className="text-xs text-muted-foreground">{t('organizations.replaceAdmin.existingHint')}</p>
            </div>
          ) : (
            <AdminFields control={form.control} />
          )}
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
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending && <LoaderCircle className="animate-spin" />}
          {t('organizations.replaceAdmin.confirm')}
        </Button>
      </DialogFooter>
    </form>
  )
}
