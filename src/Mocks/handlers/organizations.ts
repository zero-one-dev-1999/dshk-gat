/**
 * Tashkilotlar ro'yxati (filtrlar uchun). Faqat barcha tashkilotlar bilan ishlaydiganlarga:
 * Markaz mutaxassislari, xodimlarni tasdiqlovchi va tashkilotlarni boshqaruvchi. Tashkilot admini o'zinikidan
 * boshqasini bilishi shart emas — 403.
 */
import { http, HttpResponse } from 'msw'

import type { OrganizationRef, OrganizationType, Permission } from '@/Api/auth/types'

import { db } from '../db'
import { API, currentUser, problem } from '../lib/http'
import { permissionsOf } from '../lib/rolePermissions'

const ALLOWED: Permission[] = ['APPLICATION_READ_ALL', 'EMPLOYEE_APPROVE', 'ORGANIZATION_MANAGE']

export const organizationHandlers = [
  http.get(`${API}/organizations`, async ({ request }) => {
    const user = await currentUser(request)
    if (user instanceof Response) return user
    if (!permissionsOf(user.roles).some((p) => ALLOWED.includes(p))) return problem(403, 'FORBIDDEN')
    const type = new URL(request.url).searchParams.get('type') as OrganizationType | null
    const rows = (await db.all('organizations'))
      .filter((o) => !type || o.type === type)
      .map(({ id, name, type }): OrganizationRef => ({ id, name, type }))
      .sort((a, b) => a.name.localeCompare(b.name))
    return HttpResponse.json(rows)
  }),
]
