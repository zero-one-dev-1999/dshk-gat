import { delay, http, HttpResponse } from 'msw'

import type { Access, LoginRequest, Me, TokenPair } from '@/Api/auth/types'

import { db, type DbSession } from '../db'
import { API, currentUser, problem } from '../lib/http'
import { permissionsOf } from '../lib/rolePermissions'

/** Qisqa muddat — refresh oqimi demo'da ham ishlab turishi uchun */
const ACCESS_TTL_MS = 15 * 60_000
const MAX_SESSIONS = 50

function newSession(userId: string): DbSession {
  return {
    accessToken: `mock-access-${crypto.randomUUID()}`,
    refreshToken: `mock-refresh-${crypto.randomUUID()}`,
    userId,
    accessExpiresAt: Date.now() + ACCESS_TTL_MS,
  }
}

const tokens = (s: DbSession): TokenPair => ({ accessToken: s.accessToken, refreshToken: s.refreshToken })

export const authHandlers = [
  http.post(`${API}/auth/login`, async ({ request }) => {
    await delay(400)
    const body = (await request.json().catch(() => ({}))) as Partial<LoginRequest>
    const errors: Record<string, string[]> = {}
    if (!body.username?.trim()) errors.username = ['REQUIRED']
    if (!body.password) errors.password = ['REQUIRED']
    if (Object.keys(errors).length) return problem(400, 'VALIDATION_FAILED', undefined, errors)

    const user = (await db.all('users')).find((u) => u.username === body.username!.trim().toLowerCase())
    if (!user || user.password !== body.password) return problem(401, 'INVALID_CREDENTIALS')
    // Markaz tasdiqlamaguncha (Nizom 21-band) yoki rad etilgan xodim kira olmaydi
    if (user.status === 'PENDING') return problem(403, 'USER_PENDING')
    if (user.status === 'REJECTED') return problem(403, 'USER_REJECTED')
    if (user.status === 'DEACTIVATED') return problem(403, 'USER_BLOCKED')
    // Tashkilot bloklansa, uning barcha xodimlari kira olmaydi
    const org = (await db.all('organizations')).find((o) => o.id === user.organizationId)
    if (org?.status === 'BLOCKED') return problem(403, 'USER_BLOCKED')

    const session = newSession(user.id)
    const sessions = await db.all('sessions')
    await db.save('sessions', [...sessions.slice(-(MAX_SESSIONS - 1)), session])
    return HttpResponse.json(tokens(session))
  }),

  http.post(`${API}/auth/refresh`, async ({ request }) => {
    const { refreshToken } = (await request.json().catch(() => ({}))) as { refreshToken?: string }
    const sessions = await db.all('sessions')
    const old = sessions.find((s) => s.refreshToken === refreshToken)
    if (!old) return problem(401, 'INVALID_REFRESH_TOKEN')
    // Rotatsiya: eski refresh token qayta ishlamaydi
    const next = newSession(old.userId)
    await db.save('sessions', [...sessions.filter((s) => s !== old), next])
    return HttpResponse.json(tokens(next))
  }),

  http.post(`${API}/auth/logout`, async ({ request }) => {
    const { refreshToken } = (await request.json().catch(() => ({}))) as { refreshToken?: string }
    const sessions = await db.all('sessions')
    await db.save(
      'sessions',
      sessions.filter((s) => s.refreshToken !== refreshToken),
    )
    return new HttpResponse(null, { status: 204 })
  }),

  http.get(`${API}/me`, async ({ request }) => {
    const user = await currentUser(request)
    if (user instanceof Response) return user
    const org = (await db.all('organizations')).find((o) => o.id === user.organizationId)
    if (!org) return problem(500, 'ORGANIZATION_NOT_FOUND')
    return HttpResponse.json<Me>({
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      position: user.position,
      organization: { id: org.id, name: org.name, type: org.type },
    })
  }),

  http.get(`${API}/me/access`, async ({ request }) => {
    const user = await currentUser(request)
    if (user instanceof Response) return user
    return HttpResponse.json<Access>({ roles: user.roles, permissions: permissionsOf(user.roles) })
  }),
]
