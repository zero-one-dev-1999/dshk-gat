import type { Access, Role } from '@/Api/auth/types'
import { permissionsOf } from '@/Mocks/lib/rolePermissions'

import { centerQueuesFor, failedReasons, reviewDecision, systemSignals } from './reviewRules'
import type { ApplicationFile, BoundaryGeometry, FileKind } from './types'

const as = (role: Role): Access => ({ roles: [role], permissions: permissionsOf([role]) })

const file = (kind: FileKind): ApplicationFile => ({
  id: kind,
  kind,
  name: `${kind}.pdf`,
  size: 1,
  mimeType: 'application/pdf',
  uploadedAt: '',
})
const boundary: BoundaryGeometry = {
  type: 'MultiPolygon',
  coordinates: [
    [
      [
        [69.2, 41.3],
        [69.3, 41.3],
        [69.3, 41.4],
        [69.2, 41.3],
      ],
    ],
  ],
}
const complete = {
  documentName: 'Bosh reja',
  documentTypeCode: 'БР',
  soatoCode: '1726280',
  approvedAt: '2026-12-01',
  decisionNumber: '12-Q',
  files: [file('MAIN_DRAWING'), file('EXPLANATORY_NOTE'), file('APPROVAL_DOCUMENT')],
  boundary,
}

describe('reviewRules', () => {
  it('qabul qilish faqat hamma band "mos" bo\'lganda', () => {
    expect(reviewDecision({})).toBeNull()
    expect(reviewDecision({ INCOMPLETE: 'ok', MISMATCH: 'ok', NOT_COMPLIANT: 'ok' })).toBeNull()
    expect(reviewDecision({ INCOMPLETE: 'ok', MISMATCH: 'ok', NOT_COMPLIANT: 'ok', NO_APPROVAL_DOCUMENT: 'ok' })).toBe(
      'ACCEPT',
    )
  })

  it("bitta kamchilik qaytarish uchun yetarli, qolganlari belgilanmagan bo'lsa ham", () => {
    expect(reviewDecision({ MISMATCH: 'issue' })).toBe('RETURN')
    expect(
      reviewDecision({ INCOMPLETE: 'ok', MISMATCH: 'issue', NOT_COMPLIANT: 'ok', NO_APPROVAL_DOCUMENT: 'ok' }),
    ).toBe('RETURN')
  })

  it('kamchilik belgilangan bandlar Nizomdagi tartibda qaytarish sababiga aylanadi', () => {
    expect(failedReasons({ NO_APPROVAL_DOCUMENT: 'issue', INCOMPLETE: 'issue', MISMATCH: 'ok' })).toEqual([
      'INCOMPLETE',
      'NO_APPROVAL_DOCUMENT',
    ])
  })

  it("tizim faqat bor-yo'qligini aytadi: to'liq arizada signal — mos", () => {
    const s = systemSignals(complete)
    expect(s.INCOMPLETE).toEqual({ status: 'ok', missing: [] })
    expect(s.NO_APPROVAL_DOCUMENT).toEqual({ status: 'ok', missing: [] })
    // Mazmunni inson tekshiradi
    expect(s.MISMATCH).toBeUndefined()
    expect(s.NOT_COMPLIANT).toBeUndefined()
  })

  it("tasdiqlovchi hujjat yo'q bo'lsa ikki bandda ham signal chiqadi", () => {
    const s = systemSignals({ ...complete, files: [file('MAIN_DRAWING'), file('EXPLANATORY_NOTE')] })
    expect(s.INCOMPLETE).toEqual({ status: 'issue', missing: ['FILE_APPROVAL_DOCUMENT'] })
    expect(s.NO_APPROVAL_DOCUMENT?.status).toBe('issue')
  })

  it("navbatlar ruxsatga qarab: Markaz uchalasini ko'radi, GIS va tashkilot hech birini", () => {
    expect(centerQueuesFor(as('CENTER_SPECIALIST'))).toEqual(['SUBMITTED', 'GIS_RETURNED', 'APPROVED'])
    expect(centerQueuesFor(as('GIS_SPECIALIST'))).toEqual([])
    expect(centerQueuesFor(as('ORG_ADMIN'))).toEqual([])
  })
})
