/** Ariza raqami: A-YYYY-NNNN, yil ichida ketma-ket. Hujjat ID'sidan (3-ilova) farqli — bu faqat ariza uchun */
export function nextApplicationNumber(existing: string[], year: number): string {
  const prefix = `A-${year}-`
  const max = existing
    .filter((n) => n.startsWith(prefix))
    .map((n) => Number(n.slice(prefix.length)))
    .filter(Number.isFinite)
    .reduce((m, n) => Math.max(m, n), 0)
  return `${prefix}${String(max + 1).padStart(4, '0')}`
}
