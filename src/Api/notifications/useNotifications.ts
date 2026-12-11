import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { getNotificationsFn, markAllNotificationsReadFn, markNotificationReadFn } from './notificationsService'
import type { NotificationListParams } from './types'

export const NOTIFICATIONS_QUERY_KEY = ['notifications'] as const

/**
 * Qo'ng'iroqcha va sahifa. Yangi xabar boshqa foydalanuvchi amalidan paydo bo'ladi —
 * shuning uchun vaqti-vaqti bilan va oynaga qaytganda yangilanadi.
 */
export const useNotifications = (params: NotificationListParams) =>
  useQuery({
    queryKey: [...NOTIFICATIONS_QUERY_KEY, params],
    queryFn: () => getNotificationsFn(params),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  })

function useInvalidate() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY })
}

export const useMarkNotificationRead = () => {
  const invalidate = useInvalidate()
  return useMutation({ mutationFn: (id: string) => markNotificationReadFn(id), onSuccess: invalidate })
}

export const useMarkAllNotificationsRead = () => {
  const invalidate = useInvalidate()
  return useMutation({ mutationFn: markAllNotificationsReadFn, onSuccess: invalidate })
}
