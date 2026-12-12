import { format, parseISO } from 'date-fns'

/** Raqamli format barcha tillarda bir xil (dd.MM.yyyy) — davlat hujjatlarida shunday */
export const formatDate = (value: string | Date | null | undefined) =>
  value ? format(typeof value === 'string' ? parseISO(value) : value, 'dd.MM.yyyy') : '—'

export const formatDateTime = (value: string | null | undefined) =>
  value ? format(parseISO(value), 'dd.MM.yyyy HH:mm') : '—'

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** Bo'shliq bilan ajratilgan minglik: 1 234,56 */
export const formatNumber = (n: number, digits = 2) =>
  new Intl.NumberFormat('ru-RU', { maximumFractionDigits: digits }).format(n)

/** Faylni brauzerda yuklab olish */
export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Foiz: 0.8412 → "84%" */
export const formatPercent = (ratio: number) => `${Math.round(ratio * 100)}%`
