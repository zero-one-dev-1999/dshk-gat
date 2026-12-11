import { stageDeadline } from '@/Api/applications/applicationRules'
import { submissionDeadline } from '@/Api/applications/submissionRules'
import type { ApplicationListItem } from '@/Api/applications/types'
import { workDaysBetween } from '@/Lib/workdays'

export interface DeadlineInfo {
  due: Date
  /** Qolgan ish kunlari; manfiy — kechikkan */
  daysLeft: number
}

/**
 * Joriy bosqich muddati. Qoralama — tasdiqlangandan keyin yuborish muddati (10 ish kuni).
 * Qaytarilgan arizaga Nizomda muddat belgilanmagan — ko'rsatilmaydi. Yakunlangan — muddat yo'q.
 */
export function currentDeadline(
  app: Pick<ApplicationListItem, 'status' | 'approvedAt' | 'statusChangedAt'>,
  today = new Date(),
): DeadlineInfo | null {
  const due =
    app.status === 'DRAFT'
      ? submissionDeadline(app.approvedAt)
      : stageDeadline(app.status, new Date(app.statusChangedAt))
  if (!due) return null
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const end = new Date(due.getFullYear(), due.getMonth(), due.getDate())
  return { due, daysLeft: workDaysBetween(start, end) }
}
