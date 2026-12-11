import { axiosInstance } from '@/Api/axiosInstance'
import { NOTIFICATIONS_READ_ALL_URL, NOTIFICATIONS_URL, notificationReadUrl } from '@/Api/urls'

import type { NotificationListParams, NotificationPage } from './types'

export const getNotificationsFn = async (params: NotificationListParams): Promise<NotificationPage> =>
  (await axiosInstance.get<NotificationPage>(NOTIFICATIONS_URL, { params })).data

export const markNotificationReadFn = async (id: string): Promise<void> => {
  await axiosInstance.post(notificationReadUrl(id))
}

export const markAllNotificationsReadFn = async (): Promise<void> => {
  await axiosInstance.post(NOTIFICATIONS_READ_ALL_URL)
}
