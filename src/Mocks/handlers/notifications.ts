/**
 * Bildirishnomalar API: har kim faqat o'ziga yozilganlarini ko'radi.
 * Muddat ogohlantirishlari ro'yxat so'ralganda hisoblanadi (haqiqiy backend'da — rejalashtirilgan vazifa).
 */
import { http, HttpResponse } from 'msw'

import type { NotificationPage } from '@/Api/notifications/types'

import { db } from '../db'
import { API, currentUser, problem } from '../lib/http'
import { deadlineNotifications } from '../lib/notificationFanout'
import { notify } from '../lib/notify'

const BASE = `${API}/notifications`

export const notificationHandlers = [
  http.get(BASE, async ({ request }) => {
    const user = await currentUser(request)
    if (user instanceof Response) return user

    const existing = await db.all('notifications')
    const keys = new Set(existing.filter((n) => n.userId === user.id && n.key).map((n) => n.key))
    await notify(deadlineNotifications(user, await db.all('applications'), new Date()).filter((n) => !keys.has(n.key)))

    const url = new URL(request.url)
    const unreadOnly = url.searchParams.get('unread') === 'true'
    const size = Math.min(Number(url.searchParams.get('size')) || 20, 100)
    const mine = (await db.all('notifications'))
      .filter((n) => n.userId === user.id)
      .sort((a, b) => b.at.localeCompare(a.at))
    const filtered = unreadOnly ? mine.filter((n) => !n.readAt) : mine
    return HttpResponse.json<NotificationPage>({
      // eslint ignoreRestSiblings: ichki maydonlar mijozga chiqmaydi
      items: filtered.slice(0, size).map(({ userId, key, ...n }) => n),
      total: filtered.length,
      unread: mine.filter((n) => !n.readAt).length,
    })
  }),

  // /:id dan oldin
  http.post(`${BASE}/read-all`, async ({ request }) => {
    const user = await currentUser(request)
    if (user instanceof Response) return user
    const now = new Date().toISOString()
    const all = await db.all('notifications')
    await db.save(
      'notifications',
      all.map((n) => (n.userId === user.id && !n.readAt ? { ...n, readAt: now } : n)),
    )
    return new HttpResponse(null, { status: 204 })
  }),

  http.post(`${BASE}/:id/read`, async ({ request, params }) => {
    const user = await currentUser(request)
    if (user instanceof Response) return user
    const all = await db.all('notifications')
    if (!all.some((n) => n.id === params.id && n.userId === user.id)) return problem(404, 'NOT_FOUND')
    const now = new Date().toISOString()
    await db.save(
      'notifications',
      all.map((n) => (n.id === params.id && !n.readAt ? { ...n, readAt: now } : n)),
    )
    return new HttpResponse(null, { status: 204 })
  }),
]
