import type { Access, Role } from '@/Api/auth/types'
import { permissionsOf } from '@/Mocks/lib/rolePermissions'

import {
  availableActions,
  canEdit,
  canView,
  canPerform,
  currentHolder,
  isCommentRequired,
  isBlockable,
  isEditable,
  isReasonRequired,
  nextStatus,
  stageDeadline,
} from './applicationRules'

const as = (role: Role): Access => ({ roles: [role], permissions: permissionsOf([role]) })
const org = as('ORG_EMPLOYEE')
const center = as('CENTER_SPECIALIST')
const gis = as('GIS_SPECIALIST')
const admin = as('SYSTEM_ADMIN')

describe('applicationRules', () => {
  it("to'liq ijobiy oqim: tashkilot → markaz → GIS → markaz", () => {
    expect(nextStatus('DRAFT', 'SUBMIT')).toBe('SUBMITTED')
    expect(nextStatus('SUBMITTED', 'ACCEPT')).toBe('IN_GIS')
    expect(nextStatus('IN_GIS', 'GIS_APPROVE')).toBe('APPROVED')
    expect(nextStatus('APPROVED', 'PUBLISH')).toBe('PUBLISHED')
  })

  it('GIS qaytargan ariza avval markazga boradi', () => {
    expect(nextStatus('IN_GIS', 'GIS_RETURN')).toBe('GIS_RETURNED')
    expect(currentHolder('GIS_RETURNED')).toBe('CENTER')
    expect(nextStatus('GIS_RETURNED', 'ACCEPT')).toBe('IN_GIS')
    expect(nextStatus('GIS_RETURNED', 'RETURN')).toBe('RETURNED')
  })

  it("noto'g'ri holatdan o'tish yo'q", () => {
    expect(nextStatus('DRAFT', 'PUBLISH')).toBeNull()
    expect(nextStatus('PUBLISHED', 'RETURN')).toBeNull()
    expect(nextStatus('IN_GIS', 'ACCEPT')).toBeNull()
  })

  it("har bir rol faqat o'z amalini ko'radi", () => {
    expect(availableActions('DRAFT', org)).toEqual(['SUBMIT'])
    expect(availableActions('SUBMITTED', org)).toEqual([])
    expect(availableActions('SUBMITTED', center)).toEqual(['ACCEPT', 'RETURN'])
    expect(availableActions('IN_GIS', center)).toEqual([])
    expect(availableActions('IN_GIS', gis)).toEqual(['GIS_APPROVE', 'GIS_RETURN'])
    expect(availableActions('APPROVED', center)).toEqual(['PUBLISH'])
    expect(availableActions('APPROVED', gis)).toEqual([])
    expect(canPerform('SUBMITTED', 'ACCEPT', admin)).toBe(false)
    expect(canPerform('SUBMITTED', 'ACCEPT', undefined)).toBe(false)
  })

  it('qaytarishda izoh majburiy', () => {
    expect(isCommentRequired('RETURN')).toBe(true)
    expect(isCommentRequired('GIS_RETURN')).toBe(true)
    expect(isCommentRequired('ACCEPT')).toBe(false)
  })

  it("Markaz qaytarganda Nizomning 29-bandi bo'yicha sabab turi majburiy, GIS qaytarganda emas", () => {
    expect(isReasonRequired('RETURN')).toBe(true)
    expect(isReasonRequired('GIS_RETURN')).toBe(false)
    expect(isReasonRequired('ACCEPT')).toBe(false)
  })

  it('faqat qoralama va qaytarilgan ariza tahrirlanadi', () => {
    expect(isEditable('DRAFT')).toBe(true)
    expect(isEditable('RETURNED')).toBe(true)
    expect(isEditable('SUBMITTED')).toBe(false)
  })

  it('bosqich muddati ish kunlarida hisoblanadi', () => {
    // 2026-12-11 — juma
    const friday = new Date(2026, 11, 11)
    expect(stageDeadline('SUBMITTED', friday)).toEqual(new Date(2026, 11, 16))
    expect(stageDeadline('IN_GIS', friday)).toEqual(new Date(2026, 11, 18))
    expect(stageDeadline('DRAFT', friday)).toBeNull()
  })
})

describe("ko'rish va tahrirlash huquqi", () => {
  const own = { status: 'DRAFT' as const, organizationId: 'org-a' }
  const submitted = { status: 'SUBMITTED' as const, organizationId: 'org-a' }

  it("tashkilot o'z qoralamasini ko'radi va tahrirlaydi, boshqasinikini yo'q", () => {
    expect(canView(own, 'org-a', org)).toBe(true)
    expect(canEdit(own, 'org-a', org)).toBe(true)
    expect(canView(own, 'org-b', org)).toBe(false)
    expect(canEdit(submitted, 'org-a', org)).toBe(false)
  })

  it("Markaz yuborilgan arizani ko'radi, qoralamani ko'rmaydi va tahrirlamaydi", () => {
    expect(canView(submitted, 'org-center', center)).toBe(true)
    expect(canView(own, 'org-center', center)).toBe(false)
    expect(canEdit(submitted, 'org-center', center)).toBe(false)
  })
})

describe('tashkilot bloklanganda', () => {
  it("faqat jarayondagi arizalar to'xtatiladi", () => {
    expect(isBlockable('SUBMITTED')).toBe(true)
    expect(isBlockable('IN_GIS')).toBe(true)
    expect(isBlockable('RETURNED')).toBe(true)
    expect(isBlockable('DRAFT')).toBe(false)
    expect(isBlockable('PUBLISHED')).toBe(false)
    expect(isBlockable('BLOCKED')).toBe(false)
  })

  it("bloklangan arizada hech qanday amal yo'q", () => {
    expect(
      availableActions('BLOCKED', {
        roles: [],
        permissions: ['APPLICATION_REVIEW', 'SPATIAL_REVIEW', 'APPLICATION_PUBLISH', 'APPLICATION_SUBMIT'],
      }),
    ).toEqual([])
    expect(currentHolder('BLOCKED')).toBeNull()
  })
})
