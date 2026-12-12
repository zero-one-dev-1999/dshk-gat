/**
 * Diagramma seriyalari va ranglari. Rang entity'ga bog'langan: "kelib tushgan" har bir diagrammada ko'k,
 * "qaytarilgan" — to'q sariq, "hisobga olingan" — yashil-moviy (index.css → --chart-*). Tartib yoki filtr
 * o'zgarsa ham rang o'zgarmaydi.
 */
export const SERIES = ['received', 'registered', 'returned'] as const
export type Series = (typeof SERIES)[number]

export const SERIES_COLOR: Record<Series, string> = {
  received: 'var(--chart-1)',
  returned: 'var(--chart-2)',
  registered: 'var(--chart-3)',
}
