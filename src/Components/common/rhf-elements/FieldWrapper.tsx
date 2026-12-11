import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Label } from '@/Components/ui/label'

interface FieldWrapperProps {
  id: string
  label: string
  /** Zod/server xatosi — tarjima kaliti sifatida keladi */
  error?: string
  children: ReactNode
}

export default function FieldWrapper({ id, label, error, children }: FieldWrapperProps) {
  const { t } = useTranslation()
  return (
    // content-start: qo'shni maydon balandroq bo'lsa ham (izoh, xato) yorliq va input tepada qoladi —
    // aks holda grid bo'sh joyni qatorlar orasiga taqsimlab, maydonlar bir tekislikdan chiqadi
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {t(error)}
        </p>
      )}
    </div>
  )
}
