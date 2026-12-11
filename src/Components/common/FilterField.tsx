import { useId, type ReactNode } from 'react'

interface FilterFieldProps {
  label: string
  /** Yorliq elementining id'si maydonga `aria-labelledby` sifatida beriladi */
  children: (labelId: string) => ReactNode
}

/**
 * Filtr oynasidagi maydon. Yorliq `<label>` emas: uni bosganda maydon fokuslanmasin, select ochilmasin
 * (foydalanuvchi talabi) — maydon faqat o'zini bosganda faollashadi. Ekran o'quvchilar uchun bog'lanish
 * `aria-labelledby` orqali saqlanadi.
 */
export default function FilterField({ label, children }: FilterFieldProps) {
  const labelId = useId()
  return (
    <div className="grid gap-2">
      <span id={labelId} className="text-sm leading-none font-medium select-none">
        {label}
      </span>
      {children(labelId)}
    </div>
  )
}
