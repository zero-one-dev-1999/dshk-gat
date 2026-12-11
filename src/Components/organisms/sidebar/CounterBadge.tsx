/** Menyu bandi yonidagi ish soni. Menyu yig'ilganda — faqat nuqta (son sig'maydi) */
export default function CounterBadge({ count, collapsed }: { count: number; collapsed: boolean }) {
  if (!count) return null
  if (collapsed) return <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-sidebar-primary" />
  return (
    // Fon to'q — son sidebar fonining rangida, och ko'k doira ichida
    <span className="ml-auto min-w-5 rounded-full bg-sidebar-primary px-1.5 text-center text-xs leading-5 font-semibold text-sidebar">
      {count}
    </span>
  )
}
