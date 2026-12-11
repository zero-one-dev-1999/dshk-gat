import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, LoaderCircle, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm, type Path } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { apiFieldErrors, parseApiError } from '@/Api/apiError'
import type { Organization } from '@/Api/organizations/types'
import { useCreateOrganization, useUpdateOrganization } from '@/Api/organizations/useOrganizations'
import RHFInput from '@/Components/common/rhf-elements/RHFInput'
import RHFSelect from '@/Components/common/rhf-elements/RHFSelect'
import { Button } from '@/Components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/Components/ui/dialog'
import { useLookups } from '@/Features/applications/useLookups'
import { validationKey } from '@/Features/employees/employeeSchema'
import { errorMessage } from '@/Lib/errorMessage'

import AdminFields from './AdminFields'
import { emptyAdmin, organizationSchema, type OrganizationFormValues } from './organizationSchema'

interface OrganizationFormDialogProps {
  open: boolean
  /** Berilsa — tahrirlash (faqat tashkilot ma'lumotlari), aks holda ro'yxatga olish va birinchi admin */
  organization?: Organization | null
  onClose: () => void
  onSaved?: (organization: Organization) => void
}

export default function OrganizationFormDialog({ open, organization, onClose, onSaved }: OrganizationFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      {/* Sarlavha va tugmalar doim ko'rinadi — faqat o'rtadagi maydonlar aylantiriladi */}
      <DialogContent className="flex max-h-[90svh] flex-col gap-0 p-0 sm:max-w-2xl">
        {open && (
          <OrganizationForm
            key={organization?.id ?? 'new'}
            organization={organization}
            onClose={onClose}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function OrganizationForm({ organization, onClose, onSaved }: Omit<OrganizationFormDialogProps, 'open'>) {
  const { t } = useTranslation()
  const { soatoOptions } = useLookups()
  const editing = !!organization
  const create = useCreateOrganization()
  const update = useUpdateOrganization(organization?.id ?? '')
  const pending = create.isPending || update.isPending
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm<OrganizationFormValues>({
    resolver: zodResolver(organizationSchema({ editing })),
    defaultValues: {
      name: organization?.name ?? '',
      tin: organization?.tin ?? '',
      soatoCode: organization?.soatoCode ?? '',
      address: organization?.address ?? '',
      phone: organization?.phone ?? '',
      admin: emptyAdmin,
    },
  })

  const onSubmit = form.handleSubmit(async ({ admin, ...fields }) => {
    setFormError(null)
    try {
      const saved = editing ? await update.mutateAsync(fields) : await create.mutateAsync({ ...fields, admin })
      toast.success(t(editing ? 'organizations.form.updated' : 'organizations.form.created'))
      onClose()
      onSaved?.(saved)
    } catch (error) {
      const fieldErrors = Object.entries(apiFieldErrors(error))
      for (const [field, codes] of fieldErrors) {
        form.setError(field as Path<OrganizationFormValues>, { message: validationKey(codes[0]) })
      }
      if (!fieldErrors.length) setFormError(errorMessage(t, parseApiError(error)))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogHeader className="border-b px-6 pt-6 pr-12 pb-4">
        <DialogTitle>{t(editing ? 'organizations.form.editTitle' : 'organizations.form.createTitle')}</DialogTitle>
        <DialogDescription>
          {t(editing ? 'organizations.form.editText' : 'organizations.form.createText')}
        </DialogDescription>
      </DialogHeader>

      <div className="grid min-h-0 flex-1 gap-6 overflow-y-auto px-6 py-5">
        <section className="grid gap-4">
          <h3 className="text-sm font-semibold">{t('organizations.form.orgSection')}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <RHFInput control={form.control} name="name" label={t('organizations.fields.name')} autoFocus />
            </div>
            <RHFInput
              control={form.control}
              name="tin"
              label={t('organizations.fields.tin')}
              inputMode="numeric"
              maxLength={9}
              className="font-mono"
            />
            <RHFInput
              control={form.control}
              name="phone"
              type="tel"
              label={t('organizations.fields.phone')}
              placeholder="+998 71 200 00 00"
            />
            <div className="sm:col-span-2">
              <RHFSelect
                control={form.control}
                name="soatoCode"
                label={t('organizations.fields.soatoCode')}
                options={soatoOptions}
                placeholder={t('wizard.details.choose')}
              />
            </div>
            <div className="sm:col-span-2">
              <RHFInput control={form.control} name="address" label={t('organizations.fields.address')} />
            </div>
          </div>
        </section>

        {!editing && (
          <section className="grid gap-4 border-t pt-5">
            <div>
              <h3 className="text-sm font-semibold">{t('organizations.form.adminSection')}</h3>
              <p className="text-sm text-muted-foreground">{t('organizations.form.adminHint')}</p>
            </div>
            <AdminFields control={form.control} />
            <div className="flex items-start gap-3 rounded-lg border bg-muted/40 p-3">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
              <div className="text-sm">
                <p className="font-medium">
                  {t('employees.fields.role')}: {t('roles.ORG_ADMIN')}
                </p>
                <p className="text-muted-foreground">{t('organizations.form.adminRoleHint')}</p>
              </div>
            </div>
          </section>
        )}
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
          {t(editing ? 'organizations.form.save' : 'organizations.form.register')}
        </Button>
      </DialogFooter>
    </form>
  )
}
