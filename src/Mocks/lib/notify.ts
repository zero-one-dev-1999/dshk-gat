import { NOTIFICATIONS_KEPT } from '@/Api/notifications/notificationRules'

import { db } from '../db'
import type { DbNotification } from './notificationFanout'

/** Xabarlarni yozadi; har bir foydalanuvchida eng yangi NOTIFICATIONS_KEPT tasi qoladi */
export async function notify(items: DbNotification[]): Promise<void> {
  if (!items.length) return
  const all = [...(await db.all('notifications')), ...items].sort((a, b) => b.at.localeCompare(a.at))
  const perUser = new Map<string, number>()
  await db.save(
    'notifications',
    all.filter((n) => {
      const count = (perUser.get(n.userId) ?? 0) + 1
      perUser.set(n.userId, count)
      return count <= NOTIFICATIONS_KEPT
    }),
  )
}
