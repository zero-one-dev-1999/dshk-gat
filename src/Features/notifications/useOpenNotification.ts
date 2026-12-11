import { useNavigate } from 'react-router'

import type { Notification } from '@/Api/notifications/types'
import { useMarkNotificationRead } from '@/Api/notifications/useNotifications'

import { notificationPath } from './notificationView'

/** Xabarni ochish: o'qilgan deb belgilanadi (javobni kutmasdan) va tegishli sahifaga o'tiladi */
export function useOpenNotification(onOpened?: () => void) {
  const navigate = useNavigate()
  const markRead = useMarkNotificationRead()
  return (n: Notification) => {
    if (!n.readAt) markRead.mutate(n.id)
    onOpened?.()
    void navigate(notificationPath(n))
  }
}
