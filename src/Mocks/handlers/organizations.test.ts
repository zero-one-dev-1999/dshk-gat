// @vitest-environment node
/** Tashkilotlar shartnomasi: ro'yxatga olish, admin almashtirish, bloklash (arizalar bilan birga) */
import { setupServer } from 'msw/node'

import { apiErrorCode, apiFieldErrors } from '@/Api/apiError'
import { getApplicationFn } from '@/Api/applications/applicationsService'
import { loginFn } from '@/Api/auth/authService'
import { tokenStorage } from '@/Api/auth/tokenStorage'
import { getEmployeesFn } from '@/Api/employees/employeesService'
import {
  blockOrganizationFn,
  createOrganizationFn,
  getOrganizationsFn,
  replaceOrganizationAdminFn,
  unblockOrganizationFn,
  updateOrganizationFn,
} from '@/Api/organizations/organizationsService'
import type { OrganizationCreateInput } from '@/Api/organizations/types'
import { db } from '@/Mocks/db'
import { setupNodeApiEnv } from '@/test/nodeEnv'

import { handlers } from '.'

setupNodeApiEnv()
const server = setupServer(...handlers)
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(async () => {
  tokenStorage.clear()
  await db.reset()
})
afterAll(() => server.close())

async function as(username: string, password = `${username[0].toUpperCase()}${username.slice(1)}@2026`) {
  const t = await loginFn({ username, password })
  tokenStorage.set(t.accessToken, t.refreshToken)
}
const fail = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => e,
  )
const letter = () => new File(['xat'], 'xat.pdf', { type: 'application/pdf' })

const input = (over: Partial<OrganizationCreateInput> = {}): OrganizationCreateInput => ({
  name: '"Yangi loyiha" MChJ',
  tin: '301234567',
  soatoCode: '1726',
  address: "Toshkent sh., Navoiy ko'chasi, 1",
  phone: '71 200 00 00',
  admin: {
    fullName: 'Kamola Yoqubova',
    position: 'Direktor',
    phone: '90 765 43 21',
    email: 'k.yoqubova@example.uz',
    username: 'kamola',
    password: 'Kamola@2026',
  },
  ...over,
})

describe('tashkilotlar API', () => {
  it("ro'yxat: filtrlar (holat, viloyat, STIR) va hisoblagichlar", async () => {
    await as('admin')
    const all = await getOrganizationsFn({ type: 'PROJECT_ORG' })
    // Demo hajm generatori (demoVolume.ts) yana 6 ta tashkilot qo'shadi
    expect(all).toHaveLength(9)
    expect(all.map((o) => o.id)).toEqual(
      expect.arrayContaining(['org-hududloyiha', 'org-qurilish', 'org-shaharloyiha']),
    )
    const demo = all.find((o) => o.id === 'org-shaharloyiha')!
    expect(demo.admin?.username).toBe('ishtirokchi')
    expect(demo.employeeCount).toBe(2)

    expect((await getOrganizationsFn({ status: 'BLOCKED' })).map((o) => o.id)).toEqual(['org-qurilish'])
    expect((await getOrganizationsFn({ soatoCode: '1726', type: 'PROJECT_ORG' })).map((o) => o.id)).toEqual([
      'org-shaharloyiha',
    ])
    expect((await getOrganizationsFn({ q: '300000002' })).map((o) => o.id)).toEqual(['org-hududloyiha'])
  })

  it("tashkilot admini boshqa tashkilotlar ro'yxatini ololmaydi; Markaz mutaxassisi tahrirlay olmaydi", async () => {
    await as('ishtirokchi')
    expect(apiErrorCode(await fail(getOrganizationsFn({})))).toBe('FORBIDDEN')
    await as('markaz')
    expect((await getOrganizationsFn({})).length).toBeGreaterThan(0)
    expect(apiErrorCode(await fail(createOrganizationFn(input())))).toBe('FORBIDDEN')
  })

  it("ro'yxatga olingan tashkilot admini darhol kira oladi", async () => {
    await as('admin')
    const org = await createOrganizationFn(input())
    expect(org.status).toBe('ACTIVE')
    expect(org.phone).toBe('+998712000000')
    expect(org.admin?.fullName).toBe('Kamola Yoqubova')

    await as('kamola')
    expect(tokenStorage.getAccess()).toBeTruthy()
  })

  it("STIR va login band bo'lsa, noto'g'ri maydonlar — maydon bo'yicha xato", async () => {
    await as('admin')
    const taken = await fail(createOrganizationFn(input({ tin: '300000001' })))
    expect(apiErrorCode(taken)).toBe('TIN_TAKEN')
    expect(apiFieldErrors(taken).tin).toEqual(['TIN_TAKEN'])

    const login = await fail(createOrganizationFn(input({ admin: { ...input().admin, username: 'xodim' } })))
    expect(apiFieldErrors(login)['admin.username']).toEqual(['USERNAME_TAKEN'])

    const bad = await fail(
      createOrganizationFn(input({ tin: '12', soatoCode: '9999', admin: { ...input().admin, email: 'x' } })),
    )
    expect(apiFieldErrors(bad)).toMatchObject({
      tin: ['INVALID_TIN'],
      soatoCode: ['UNKNOWN_SOATO'],
      'admin.email': ['INVALID_EMAIL'],
    })
  })

  it('nomi tahrirlansa arizalardagi tashkilot nomi ham yangilanadi', async () => {
    await as('admin')
    const [org] = await getOrganizationsFn({ q: '300000001' })
    await updateOrganizationFn(org.id, {
      name: '"Shaharloyiha" AJ',
      tin: org.tin!,
      soatoCode: org.soatoCode!,
      address: org.address,
      phone: org.phone,
    })
    expect((await getApplicationFn('app-0002')).organization.name).toBe('"Shaharloyiha" AJ')
  })

  it("bloklash: sababsiz bo'lmaydi; xodimlar kira olmaydi, jarayondagi arizalar BLOCKED, keyin tiklanadi", async () => {
    await as('admin')
    expect(apiErrorCode(await fail(blockOrganizationFn('org-hududloyiha', ' ')))).toBe('COMMENT_REQUIRED')
    const blocked = await blockOrganizationFn('org-hududloyiha', 'Litsenziya muddati tugagan')
    expect(blocked.status).toBe('BLOCKED')
    expect(blocked.blockedBy?.id).toBe('u-admin')

    const app = await getApplicationFn('app-0008')
    expect(app.status).toBe('BLOCKED')
    expect(app.statusBeforeBlock).toBe('APPROVED')
    expect(app.history.at(-1)).toMatchObject({ action: 'BLOCK', comment: 'Litsenziya muddati tugagan' })
    expect(apiErrorCode(await fail(loginFn({ username: 'hudud', password: 'Hudud@2026' })))).toBe('USER_BLOCKED')
    expect(apiErrorCode(await fail(blockOrganizationFn('org-hududloyiha', 'yana')))).toBe('INVALID_TRANSITION')

    await unblockOrganizationFn('org-hududloyiha')
    const restored = await getApplicationFn('app-0008')
    expect(restored.status).toBe('APPROVED')
    expect(restored.statusBeforeBlock).toBeNull()
    await as('hudud')
    expect(tokenStorage.getAccess()).toBeTruthy()
  })

  it("admin almashtirish: xat majburiy; eski admin o'chiriladi, yangisi kiradi", async () => {
    await as('admin')
    const noLetter = await fail(
      replaceOrganizationAdminFn('org-shaharloyiha', {
        mode: 'EXISTING',
        employeeId: 'u-xodim',
        letter: new File([''], 'xat.exe'),
      }),
    )
    expect(apiFieldErrors(noLetter).letter).toEqual(['FILE_TYPE_NOT_ALLOWED'])
    // Tasdiqlanmagan xodim admin bo'la olmaydi
    const pending = await fail(
      replaceOrganizationAdminFn('org-shaharloyiha', { mode: 'EXISTING', employeeId: 'u-aziz', letter: letter() }),
    )
    expect(apiErrorCode(pending)).toBe('EMPLOYEE_NOT_ELIGIBLE')

    const org = await replaceOrganizationAdminFn('org-shaharloyiha', {
      mode: 'EXISTING',
      employeeId: 'u-xodim',
      letter: letter(),
    })
    expect(org.admin?.id).toBe('u-xodim')
    expect(apiErrorCode(await fail(loginFn({ username: 'ishtirokchi', password: 'Ishtirokchi@2026' })))).toBe(
      'USER_BLOCKED',
    )

    await as('xodim')
    const employees = await getEmployeesFn({})
    expect(employees.find((e) => e.id === 'u-tashkilot')?.status).toBe('DEACTIVATED')
    expect(employees.find((e) => e.id === 'u-xodim')?.roles).toEqual(['ORG_ADMIN'])
  })

  it('admin almashtirish: yangi shaxs', async () => {
    await as('admin')
    const org = await replaceOrganizationAdminFn('org-hududloyiha', {
      mode: 'NEW',
      ...input().admin,
      letter: letter(),
    })
    expect(org.admin?.username).toBe('kamola')
    await as('kamola')
    expect(tokenStorage.getAccess()).toBeTruthy()
  })
})
