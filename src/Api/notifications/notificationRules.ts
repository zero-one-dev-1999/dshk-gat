/** Bildirishnoma qoidalari — sof funksiyalar (mock server ham shulardan foydalanadi) */
import type { ApplicationStatus } from '@/Api/applications/types'
import type { Permission } from '@/Api/auth/types'

import type { NotificationType } from './types'

/** Muddat ertaga yoki bugun tugasa — ogohlantirish, o'tib ketgan bo'lsa — kechikish */
export function deadlineAlert(
  daysLeft: number,
): Extract<NotificationType, 'DEADLINE_SOON' | 'DEADLINE_OVERDUE'> | null {
  if (daysLeft < 0) return 'DEADLINE_OVERDUE'
  return daysLeft <= 1 ? 'DEADLINE_SOON' : null
}

/**
 * Ariza shu holatda kimning navbatida turadi — muddat ogohlantirishi o'sha ruxsat egalariga boradi.
 * Qoralama — tashkilotniki (yuborish muddati), faqat o'z tashkilotiga.
 */
export const DEADLINE_HOLDER: Partial<Record<ApplicationStatus, Permission>> = {
  DRAFT: 'APPLICATION_CREATE',
  SUBMITTED: 'APPLICATION_REVIEW',
  GIS_RETURNED: 'APPLICATION_REVIEW',
  IN_GIS: 'SPATIAL_REVIEW',
  APPROVED: 'APPLICATION_PUBLISH',
}

/** Bitta foydalanuvchida saqlanadigan eng ko'p xabar — eskilari o'chadi */
export const NOTIFICATIONS_KEPT = 100
