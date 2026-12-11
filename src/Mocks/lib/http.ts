/** Mock handlerlar uchun umumiy yordamchilar: RFC 7807 javob, til, joriy foydalanuvchi */
import { HttpResponse } from 'msw'

import type { ProblemDetails } from '@/Api/apiError'
import { cyrToLat } from '@/Lib/translit'

import { db } from '../db'
import type { DbUser } from '../data/seed'

/** Barcha handlerlar shu prefiks bilan: baseURL qanday bo'lmasin (`/api`, `https://host/api`) ushlanadi */
export const API = '*/api'

export function problem(status: number, code: string, detail?: string, errors?: ProblemDetails['errors']): Response {
  return HttpResponse.json<ProblemDetails>(
    { type: 'about:blank', title: code, status, code, detail, errors },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  )
}

/**
 * Ma'lumotnomalar manbada o'zbek kirillida. Hozircha rus va ingliz tarjimasi yo'q —
 * uz-Cyrl dan boshqa barcha tillarga lotin ko'rinishi qaytadi.
 */
export function localizer(request: Request): (text: string) => string {
  const lang = request.headers.get('Accept-Language') ?? 'uz'
  return lang === 'uz-Cyrl' ? (t) => t : cyrToLat
}

/** Bearer token bo'yicha foydalanuvchi; topilmasa yoki muddati o'tgan bo'lsa 401 javob */
export async function currentUser(request: Request): Promise<DbUser | Response> {
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '')
  if (!token) return problem(401, 'UNAUTHORIZED')
  const session = (await db.all('sessions')).find((s) => s.accessToken === token)
  if (!session) return problem(401, 'UNAUTHORIZED')
  if (session.accessExpiresAt < Date.now()) return problem(401, 'TOKEN_EXPIRED')
  const user = (await db.all('users')).find((u) => u.id === session.userId && u.status === 'ACTIVE')
  if (!user) return problem(401, 'UNAUTHORIZED')
  // Bloklangan tashkilot xodimi — ochiq sessiyasi bo'lsa ham
  const org = (await db.all('organizations')).find((o) => o.id === user.organizationId)
  return org?.status === 'BLOCKED' ? problem(401, 'UNAUTHORIZED') : user
}
