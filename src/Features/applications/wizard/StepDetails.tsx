import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarClock, LoaderCircle } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { apiFieldErrors } from '@/Api/apiError'
import { submissionDeadline } from '@/Api/applications/submissionRules'
import type { Application } from '@/Api/applications/types'
import { useCreateApplication, useUpdateApplication } from '@/Api/applications/useApplications'
import { useDocumentTypes, useSoato } from '@/Api/references/useReferences'
import RHFInput from '@/Components/common/rhf-elements/RHFInput'
import RHFSelect, { type SelectOption } from '@/Components/common/rhf-elements/RHFSelect'
import { Button } from '@/Components/ui/button'
import { Card, CardContent, CardFooter } from '@/Components/ui/card'
import { formatDate } from '@/Lib/format'
import { cn } from '@/Lib/utils'
import { paths } from '@/Routes/paths'

import { detailsSchema, type DetailsValues } from './detailsSchema'

interface StepDetailsProps {
  app?: Application
  onSaved: (app: Application) => void
}

const todayIso = () => new Date().toLocaleDateString('sv-SE') // YYYY-MM-DD, mahalliy vaqt bo'yicha

export default function StepDetails({ app, onSaved }: StepDetailsProps) {
  const { t } = useTranslation()
  const { data: types } = useDocumentTypes()
  const { data: soato } = useSoato()
  const create = useCreateApplication()
  const update = useUpdateApplication(app?.id ?? '')

  const form = useForm<DetailsValues>({
    resolver: zodResolver(detailsSchema),
    defaultValues: {
      documentName: app?.documentName ?? '',
      documentTypeCode: app?.documentTypeCode ?? '',
      soatoCode: app?.soatoCode ?? '',
      approvedAt: app?.approvedAt ?? '',
      decisionNumber: app?.decisionNumber ?? '',
    },
  })
  const approvedAt = useWatch({ control: form.control, name: 'approvedAt' })
  const deadline = submissionDeadline(approvedAt)
  const overdue = !!deadline && deadline < new Date(new Date().toDateString())

  const typeOptions: SelectOption[] = (types ?? []).map((d) => ({ value: d.code, label: `${d.code} — ${d.name}` }))
  // Viloyat sarlavhasi ostida: viloyatning o'zi va uning tuman/shaharlari
  const soatoOptions: SelectOption[] = (soato ?? [])
    .filter((u) => u.level === 'REGION')
    .flatMap((region) => [
      { value: region.code, label: region.name, group: region.name },
      ...(soato ?? [])
        .filter((u) => u.parentCode === region.code)
        .map((u) => ({ value: u.code, label: `${u.name} (${u.code})`, group: region.name })),
    ])

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const saved = app ? await update.mutateAsync(values) : await create.mutateAsync(values)
      onSaved(saved)
    } catch (error) {
      for (const [field, codes] of Object.entries(apiFieldErrors(error))) {
        if (field in values) form.setError(field as keyof DetailsValues, { message: `validation.${codes[0]}` })
      }
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <RHFInput
              control={form.control}
              name="documentName"
              label={t('applications.fields.documentName')}
              placeholder={t('wizard.details.documentNamePlaceholder')}
              autoFocus={!app}
            />
          </div>
          <RHFSelect
            control={form.control}
            name="documentTypeCode"
            label={t('applications.fields.documentTypeCode')}
            options={typeOptions}
            placeholder={t('wizard.details.choose')}
          />
          <RHFSelect
            control={form.control}
            name="soatoCode"
            label={t('applications.fields.soatoCode')}
            options={soatoOptions}
            placeholder={t('wizard.details.choose')}
          />
          <div className="space-y-2">
            <RHFInput
              control={form.control}
              name="approvedAt"
              type="date"
              max={todayIso()}
              label={t('applications.fields.approvedAt')}
            />
            {deadline && (
              <p
                className={cn(
                  'flex items-center gap-1.5 text-xs',
                  overdue ? 'text-destructive' : 'text-muted-foreground',
                )}
              >
                <CalendarClock className="size-3.5" />
                {t(overdue ? 'wizard.details.deadlinePassed' : 'wizard.details.deadline', {
                  date: formatDate(deadline),
                })}
              </p>
            )}
          </div>
          <RHFInput
            control={form.control}
            name="decisionNumber"
            label={t('applications.fields.decisionNumber')}
            placeholder={t('wizard.details.decisionNumberPlaceholder')}
          />
        </CardContent>
        <CardFooter className="justify-between border-t">
          <Button asChild variant="ghost">
            <Link to={paths.applications}>{t('common.cancel')}</Link>
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <LoaderCircle className="animate-spin" />}
            {app ? t('wizard.saveAndNext') : t('wizard.createAndNext')}
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}
