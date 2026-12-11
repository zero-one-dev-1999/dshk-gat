import { can, canAny, hasRole } from './accessRules'
import type { Access } from './types'

const org: Access = { roles: ['ORG_EMPLOYEE'], permissions: ['REFERENCE_READ', 'APPLICATION_CREATE'] }

describe('accessRules', () => {
  it('access yuklanmagan bo‘lsa hech narsa ruxsat etilmaydi', () => {
    expect(can(undefined, 'REFERENCE_READ')).toBe(false)
    expect(canAny(undefined, ['REFERENCE_READ'])).toBe(false)
    expect(hasRole(undefined, 'ORG_EMPLOYEE')).toBe(false)
  })

  it('bitta va bir nechta ruxsat', () => {
    expect(can(org, 'APPLICATION_CREATE')).toBe(true)
    expect(can(org, ['APPLICATION_CREATE', 'REFERENCE_READ'])).toBe(true)
    expect(can(org, ['APPLICATION_CREATE', 'APPLICATION_REVIEW'])).toBe(false)
    expect(canAny(org, ['APPLICATION_REVIEW', 'APPLICATION_CREATE'])).toBe(true)
  })

  it('rol tekshiruvi', () => {
    expect(hasRole(org, 'ORG_EMPLOYEE')).toBe(true)
    expect(hasRole(org, 'ORG_ADMIN')).toBe(false)
  })
})
