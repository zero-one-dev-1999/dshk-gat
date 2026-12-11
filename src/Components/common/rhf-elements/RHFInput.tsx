import type { ComponentProps } from 'react'
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form'

import { Input } from '@/Components/ui/input'

import FieldWrapper from './FieldWrapper'

type RHFInputProps<T extends FieldValues> = Omit<ComponentProps<typeof Input>, 'name' | 'defaultValue'> & {
  control: Control<T>
  name: Path<T>
  label: string
}

export default function RHFInput<T extends FieldValues>({ control, name, label, ...inputProps }: RHFInputProps<T>) {
  const { field, fieldState } = useController({ control, name })
  const id = `field-${name}`
  return (
    <FieldWrapper id={id} label={label} error={fieldState.error?.message}>
      <Input
        id={id}
        aria-invalid={fieldState.invalid}
        aria-describedby={fieldState.error ? `${id}-error` : undefined}
        {...inputProps}
        {...field}
        value={field.value ?? ''}
      />
    </FieldWrapper>
  )
}
