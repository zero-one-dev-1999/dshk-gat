/**
 * Tahliliy ko'rsatkichlar API shartnomasi.
 *
 * GET /analytics/summary?from=YYYY-MM-DD&to=YYYY-MM-DD[&regionCode=NNNN]
 *   Hisob foydalanuvchi ko'ra oladigan arizalar ustida (applicationRules.canView): tashkilot — o'zinikini,
 *   Markaz — hammasini (boshqalarning qoralamasidan tashqari). Shuning uchun alohida ruxsat talab qilinmaydi.
 *   Tashkilotlar kesimi — faqat REPORT_READ; xodim tasdig'i bosqichi (Nizom 21-band) — xodimlar bilan
 *   ishlaydiganlarga (Markaz — hamma, tashkilot admini — o'z xodimlari).
 *
 * Xato kodlari:
 *   400 VALIDATION_FAILED (errors.from/to — INVALID_RANGE, errors.regionCode — UNKNOWN_SOATO)
 */
import { delay, http, HttpResponse } from 'msw'

import { isValidRange, summarize } from '@/Api/analytics/analyticsRules'
import { canView } from '@/Api/applications/applicationRules'
import { can, canAny } from '@/Api/auth/accessRules'
import type { Access } from '@/Api/auth/types'

import { DOCUMENT_TYPES } from '../data/documentTypes'
import { SOATO_UNITS } from '../data/soato'
import { db } from '../db'
import { API, currentUser, problem } from '../lib/http'
import { permissionsOf } from '../lib/rolePermissions'

const REGION_CODES = SOATO_UNITS.filter((u) => u.level === 'REGION').map((u) => u.code)

export const analyticsHandlers = [
  http.get(`${API}/analytics/summary`, async ({ request }) => {
    const user = await currentUser(request)
    if (user instanceof Response) return user
    const access: Access = { roles: user.roles, permissions: permissionsOf(user.roles) }

    const params = new URL(request.url).searchParams
    const from = params.get('from')
    const to = params.get('to')
    const regionCode = params.get('regionCode') || undefined
    if (!isValidRange(from, to))
      return problem(400, 'VALIDATION_FAILED', undefined, { from: ['INVALID_RANGE'], to: ['INVALID_RANGE'] })
    if (regionCode && !REGION_CODES.includes(regionCode))
      return problem(400, 'VALIDATION_FAILED', undefined, { regionCode: ['UNKNOWN_SOATO'] })

    await delay(250)
    const apps = (await db.all('applications')).filter(
      (a) =>
        canView({ status: a.status, organizationId: a.organization.id }, user.organizationId, access) &&
        (!regionCode || a.soatoCode.startsWith(regionCode)),
    )

    const users = await db.all('users')
    const employees = canAny(access, ['REPORT_READ', 'EMPLOYEE_APPROVE'])
      ? users
      : can(access, 'EMPLOYEE_MANAGE')
        ? users.filter((u) => u.organizationId === user.organizationId)
        : undefined

    return HttpResponse.json(
      summarize(apps, {
        from: from!,
        to: to!,
        today: new Date(),
        regionCodes: regionCode ? [regionCode] : REGION_CODES,
        documentTypeCodes: DOCUMENT_TYPES.map((d) => d.code),
        // Viloyat bo'yicha filtrlanganda xodimlar viloyatga bog'lanmagan — bu bosqich ko'rsatilmaydi
        employees: regionCode ? undefined : employees,
        includeOrganizations: can(access, 'REPORT_READ'),
      }),
    )
  }),
]
