import type { Role } from '@/Api/auth/types'
import { permissionsOf } from '@/Mocks/lib/rolePermissions'

import { analyticsSections } from './analyticsSections'

const sectionsOf = (role: Role) => [...analyticsSections({ roles: [role], permissions: permissionsOf([role]) })].sort()

describe('bosh sahifa bloklari', () => {
  it("rahbar va Markaz hammasini ko'radi; tashkilotlar kesimi — hisobot ruxsati bilan", () => {
    expect(sectionsOf('LEADER')).toEqual(
      ['documentTypes', 'kpis', 'organizations', 'regionFilter', 'regions', 'returnReasons', 'stages', 'trend'].sort(),
    )
    // Yig'ma hisobotni Markaz tuzadi (Nizom 10-band)
    expect(sectionsOf('CENTER_SPECIALIST')).toContain('organizations')
  })

  it("tashkilot o'z oqimi, muddatlari va sabablarini ko'radi — reyestr kesimlarisiz", () => {
    expect(sectionsOf('ORG_EMPLOYEE')).toEqual(['kpis', 'returnReasons', 'stages', 'trend'])
  })

  it("GIS — faqat reyestr ko'rsatkichlari, ishtirokchilar kesimisiz", () => {
    expect(sectionsOf('GIS_SPECIALIST')).toEqual(['documentTypes', 'kpis', 'regionFilter', 'regions', 'trend'])
  })

  it("ruxsat bo'lmasa hech narsa", () => {
    expect(analyticsSections(undefined).size).toBe(0)
  })
})
