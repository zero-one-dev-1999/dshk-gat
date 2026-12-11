/** Bildirishnomani ko'rsatish uchun sof yordamchilar: qayerga olib boradi va qaysi kun guruhida turadi */
import type { Notification } from '@/Api/notifications/types'
import { applicationPath, paths } from '@/Routes/paths'

/**
 * Xabar bosilganda ochiladigan sahifa. Xodim — tegishli holat tabi (tasdiqlovchi navbati yoki admin ro'yxati);
 * tashkilot xabarlari uning a'zolariga boradi — ular Tashkilotlar sahifasini ko'rmaydi.
 */
export function notificationPath(n: Pick<Notification, 'type' | 'target'>): string {
  switch (n.target.kind) {
    case 'APPLICATION':
      return applicationPath(n.target.id)
    case 'EMPLOYEE':
      return `${paths.employees}?tab=${n.target.status}`
    case 'ORGANIZATION':
      return n.type === 'ADMIN_ASSIGNED' ? paths.employees : paths.applications
  }
}

export type DayGroup = { day: 'today' | 'yesterday' | 'earlier'; date: string; items: Notification[] }

const localDay = (d: Date) => d.toLocaleDateString('sv-SE') // YYYY-MM-DD, mahalliy vaqt bo'yicha

/** Ro'yxat yangidan eskiga tartiblangan bo'lishi kerak; har bir kalendar kuni — bitta guruh */
export function groupByDay(items: Notification[], now = new Date()): DayGroup[] {
  const today = localDay(now)
  const yesterday = localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
  const groups: DayGroup[] = []
  for (const n of items) {
    const date = localDay(new Date(n.at))
    const last = groups.at(-1)
    if (last?.date === date) last.items.push(n)
    else groups.push({ day: date === today ? 'today' : date === yesterday ? 'yesterday' : 'earlier', date, items: [n] })
  }
  return groups
}
