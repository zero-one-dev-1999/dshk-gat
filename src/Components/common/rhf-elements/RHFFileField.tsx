import { FileText, Upload } from 'lucide-react'
import { useRef } from 'react'
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { Button } from '@/Components/ui/button'
import { Label } from '@/Components/ui/label'
import { formatBytes } from '@/Lib/format'
import { cn } from '@/Lib/utils'

interface RHFFileFieldProps<T extends FieldValues> {
  control: Control<T>
  /** Qiymati `File | null` */
  name: Path<T>
  label: string
  /** Fayl tanlanmaganda ko'rinadigan izoh (turlari, hajmi) */
  hint: string
  rule: { extensions: string[]; maxMb: number }
  /** Serverda turgan avvalgi fayl — yangisi tanlanmasa u qoladi */
  current?: { name: string; size: number } | null
  keepHint?: string
}

/**
 * Bitta fayl tanlash. Xato kodi: REQUIRED yoki fayl qoidalari kodi (FILE_TYPE_NOT_ALLOWED, ...) —
 * matni `fileErrors.*` dan ruxsat etilgan turlar va hajm bilan olinadi.
 */
export default function RHFFileField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  rule,
  current,
  keepHint,
}: RHFFileFieldProps<T>) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const { field, fieldState } = useController({ control, name })
  const id = `field-${name}`
  const file = field.value as File | null
  const shown = file ?? current
  const code = fieldState.error?.message
  const error =
    code &&
    (code === 'REQUIRED'
      ? t('validation.required')
      : t(`fileErrors.${code}`, { extensions: rule.extensions.join(', '), max: rule.maxMb }))

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div
        className={cn(
          'flex items-center gap-3 rounded-lg border border-dashed p-3',
          fieldState.invalid && 'border-destructive',
        )}
      >
        <FileText className="size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1 text-sm">
          {shown ? (
            <>
              <p className="truncate font-medium">{shown.name}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(shown.size)}</p>
            </>
          ) : (
            <p className="text-muted-foreground">{hint}</p>
          )}
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
          <Upload />
          {t(shown ? 'employees.form.replaceFile' : 'employees.form.chooseFile')}
        </Button>
        <input
          ref={inputRef}
          id={id}
          type="file"
          className="sr-only"
          accept={rule.extensions.map((e) => `.${e}`).join(',')}
          aria-invalid={fieldState.invalid}
          onChange={(e) => {
            field.onChange(e.target.files?.[0] ?? null)
            e.target.value = '' // shu faylni qayta tanlasa ham onChange ishlasin
          }}
        />
      </div>
      {current && !file && keepHint && <p className="text-xs text-muted-foreground">{keepHint}</p>}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
