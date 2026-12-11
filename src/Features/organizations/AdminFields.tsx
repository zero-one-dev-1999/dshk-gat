import type { Control, FieldValues, Path } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import RHFInput from '@/Components/common/rhf-elements/RHFInput'
import RHFPassword from '@/Components/common/rhf-elements/RHFPassword'

/** Tashkilot admini maydonlari — `admin.*` ostida (ro'yxatga olish va almashtirish formalarida bir xil) */
export default function AdminFields<T extends FieldValues>({ control }: { control: Control<T> }) {
  const { t } = useTranslation()
  const name = (field: string) => `admin.${field}` as Path<T>
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <RHFInput control={control} name={name('fullName')} label={t('employees.fields.fullName')} />
      </div>
      <RHFInput control={control} name={name('position')} label={t('employees.fields.position')} />
      <RHFInput
        control={control}
        name={name('phone')}
        type="tel"
        label={t('employees.fields.phone')}
        placeholder="+998 90 123 45 67"
      />
      <div className="sm:col-span-2">
        <RHFInput control={control} name={name('email')} type="email" label={t('employees.fields.email')} />
      </div>
      <div className="space-y-1.5">
        <RHFInput
          control={control}
          name={name('username')}
          label={t('employees.fields.username')}
          autoComplete="off"
          className="font-mono"
        />
        <p className="text-xs text-muted-foreground">{t('employees.hints.username')}</p>
      </div>
      <div className="space-y-1.5">
        <RHFPassword
          control={control}
          name={name('password')}
          label={t('employees.fields.password')}
          autoComplete="new-password"
        />
        <p className="text-xs text-muted-foreground">{t('employees.hints.password')}</p>
      </div>
    </div>
  )
}
