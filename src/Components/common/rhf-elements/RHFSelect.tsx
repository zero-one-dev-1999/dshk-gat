import { useController, type Control, type FieldValues, type Path } from 'react-hook-form'

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/Components/ui/select'

import FieldWrapper from './FieldWrapper'

export interface SelectOption {
  value: string
  label: string
  /** Bir xil `group` dagi variantlar sarlavha ostida yig'iladi */
  group?: string
}

interface RHFSelectProps<T extends FieldValues> {
  control: Control<T>
  name: Path<T>
  label: string
  options: SelectOption[]
  placeholder?: string
  disabled?: boolean
}

export default function RHFSelect<T extends FieldValues>({
  control,
  name,
  label,
  options,
  placeholder,
  disabled,
}: RHFSelectProps<T>) {
  const { field, fieldState } = useController({ control, name })
  // value/onChange Select'ga, qolgani (ref, onBlur, name) trigger'ga — fokus xatoli maydonga o'tishi uchun
  const { value, onChange, ...triggerProps } = field
  const id = `field-${name}`
  const groups = [...new Set(options.map((o) => o.group ?? ''))]

  return (
    <FieldWrapper id={id} label={label} error={fieldState.error?.message}>
      <Select value={value || undefined} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} {...triggerProps} aria-invalid={fieldState.invalid} className="w-full">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="max-h-80">
          {groups.map((g) =>
            g ? (
              <SelectGroup key={g}>
                <SelectLabel>{g}</SelectLabel>
                {options
                  .filter((o) => o.group === g)
                  .map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
              </SelectGroup>
            ) : (
              options
                .filter((o) => !o.group)
                .map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))
            ),
          )}
        </SelectContent>
      </Select>
    </FieldWrapper>
  )
}
