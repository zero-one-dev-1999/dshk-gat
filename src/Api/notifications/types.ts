/**
 * Bildirishnomalar. Voqea sodir bo'lganda server kimga tegishli bo'lsa (ruxsat va tashkilot bo'yicha)
 * o'shalarga yozadi. Matn serverdan kelmaydi: `type` + `params` dan foydalanuvchi tilida yig'iladi.
 */
export const NOTIFICATION_TYPES = [
  // Markazga
  'APPLICATION_SUBMITTED',
  'APPLICATION_GIS_RETURNED',
  'APPLICATION_GIS_APPROVED',
  'EMPLOYEE_SUBMITTED',
  // GIS ga
  'APPLICATION_IN_GIS',
  // Tashkilotga
  'APPLICATION_ACCEPTED',
  'APPLICATION_RETURNED',
  'APPLICATION_PUBLISHED',
  'EMPLOYEE_APPROVED',
  'EMPLOYEE_REJECTED',
  'ORGANIZATION_UNBLOCKED',
  'ADMIN_ASSIGNED',
  // Ariza kimning navbatida bo'lsa o'shanga — ro'yxat ochilganda hisoblanadi
  'DEADLINE_SOON',
  'DEADLINE_OVERDUE',
] as const
export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

export type NotificationTarget =
  | { kind: 'APPLICATION'; id: string }
  | { kind: 'EMPLOYEE'; id: string; status: 'PENDING' | 'ACTIVE' | 'REJECTED' }
  | { kind: 'ORGANIZATION'; id: string }

export interface Notification {
  id: string
  type: NotificationType
  at: string
  readAt: string | null
  target: NotificationTarget
  /** Matn uchun qiymatlar: number, document, employee, organization, actor, comment, days */
  params: Record<string, string>
}

export interface NotificationListParams {
  unread?: boolean
  size?: number
}

export interface NotificationPage {
  items: Notification[]
  total: number
  unread: number
}
