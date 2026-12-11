import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { Button } from '@/Components/ui/button'
import { Input } from '@/Components/ui/input'

import FieldWrapper from './FieldWrapper'

interface RHFPasswordProps<T extends FieldValues> {
  control: Control<T>
  name: Path<T>
  label: string
  autoComplete?: string
}

export default function RHFPassword<T extends FieldValues>({
  control,
  name,
  label,
  autoComplete,
}: RHFPasswordProps<T>) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)
  const { field, fieldState } = useController({ control, name })
  const id = `field-${name}`

  return (
    <FieldWrapper id={id} label={label} error={fieldState.error?.message}>
      <div className="relative">
        <Input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          aria-invalid={fieldState.invalid}
          aria-describedby={fieldState.error ? `${id}-error` : undefined}
          className="pr-10"
          {...field}
          value={field.value ?? ''}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="absolute top-0.5 right-0.5 text-muted-foreground"
          aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </Button>
      </div>
    </FieldWrapper>
  )
}
