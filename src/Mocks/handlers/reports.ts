/**
 * Yig'ma hisobot API shartnomasi (Nizom 10-band).
 *
 * GET /reports/consolidated?period=2026-11 | 2026-Q4 | 2026
 *   Faqat REPORT_READ. Hisob butun reyestr bo'yicha (tashkilotlarning qoralamalaridan tashqari — canView).
 *   Tugamagan davr bugun bilan kesiladi (javobda complete: false).
 *
 * Xato kodlari:
 *   403 FORBIDDEN
 *   400 VALIDATION_FAILED (errors.period — INVALID_PERIOD: noto'g'ri yozilgan, kelajakdagi yoki tizim
 *       ishga tushgunga qadar bo'lgan davr)
 */
import { delay, http, HttpResponse } from 'msw'

import { canView } from '@/Api/applications/applicationRules'
import { can } from '@/Api/auth/accessRules'
import type { Access } from '@/Api/auth/types'
import { consolidatedReport } from '@/Api/reports/reportRules'

import { DOCUMENT_TYPES } from '../data/documentTypes'
import { SOATO_UNITS } from '../data/soato'
import { db } from '../db'
import { API, currentUser, problem } from '../lib/http'
import { permissionsOf } from '../lib/rolePermissions'

const REGION_CODES = SOATO_UNITS.filter((u) => u.level === 'REGION').map((u) => u.code)

export const reportHandlers = [
  http.get(`${API}/reports/consolidated`, async ({ request }) => {
    const user = await currentUser(request)
    if (user instanceof Response) return user
    const access: Access = { roles: user.roles, permissions: permissionsOf(user.roles) }
    if (!can(access, 'REPORT_READ')) return problem(403, 'FORBIDDEN')

    await delay(300)
    const apps = (await db.all('applications')).filter((a) =>
      canView({ status: a.status, organizationId: a.organization.id }, user.organizationId, access),
    )
    const report = consolidatedReport(apps, {
      period: new URL(request.url).searchParams.get('period') ?? '',
      today: new Date(),
      regionCodes: REGION_CODES,
      documentTypeCodes: DOCUMENT_TYPES.map((d) => d.code),
      employees: await db.all('users'),
    })
    if (!report) return problem(400, 'VALIDATION_FAILED', undefined, { period: ['INVALID_PERIOD'] })
    return HttpResponse.json(report)
  }),
]
