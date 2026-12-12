// @vitest-environment node
/** Xodimlarni ro'yxatdan o'tkazish shartnomasi: admin yaratadi → Markaz tasdiqlaydi / rad etadi */
import { setupServer } from 'msw/node'

import { apiErrorCode, apiFieldErrors } from '@/Api/apiError'
import { loginFn } from '@/Api/auth/authService'
import { tokenStorage } from '@/Api/auth/tokenStorage'
import {
  createEmployeeFn,
  decideEmployeeFn,
  downloadEmployeeDocumentFn,
  getEmployeesFn,
  getEmployeeStatsFn,
  updateEmployeeFn,
} from '@/Api/employees/employeesService'
import type { EmployeeInput } from '@/Api/employees/types'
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

const input = (over: Partial<EmployeeInput> = {}): EmployeeInput => ({
  fullName: 'Olim Yusupov',
  position: 'Muhandis',
  phone: '90 123 45 67',
  email: 'O.Yusupov@example.uz',
  username: 'olim',
  password: 'Olim@2026',
  document: new File(['buyruq'], 'buyruq.pdf', { type: 'application/pdf' }),
  ...over,
})

describe('xodimlar API', () => {
  it("admin faqat o'z tashkiloti xodimlarini, Markaz loyiha tashkilotlarinikini ko'radi", async () => {
    await as('ishtirokchi')
    const own = await getEmployeesFn({})
    expect(own.every((e) => e.organization.id === 'org-shaharloyiha')).toBe(true)
    expect(own.some((e) => e.id === 'u-aziz')).toBe(true)

    await as('admin')
    const pending = await getEmployeesFn({ status: 'PENDING' })
    // Eng eski yuborilgani birinchi — muddati yaqin
    expect(pending.map((e) => e.id)).toEqual(['u-javlon', 'u-aziz'])
    const all = await getEmployeesFn({})
    expect(all.some((e) => e.organization.type === 'CENTER')).toBe(false)
    expect((await getEmployeeStatsFn({})).byStatus.PENDING).toBe(2)

    // Tashkilot filtri ro'yxatga ham, hisoblagichga ham ta'sir qiladi
    const hudud = await getEmployeesFn({ organizationId: 'org-hududloyiha' })
    expect(hudud.every((e) => e.organization.id === 'org-hududloyiha')).toBe(true)
    expect((await getEmployeeStatsFn({ organizationId: 'org-hududloyiha' })).byStatus.PENDING).toBe(1)
  })

  it("ruxsati yo'q foydalanuvchiga 403", async () => {
    await as('markaz')
    expect(apiErrorCode(await fail(getEmployeesFn({})))).toBe('FORBIDDEN')
  })

  it('yaratilgan xodim tasdiqlanmaguncha kira olmaydi, tasdiqdan keyin kiradi', async () => {
    await as('ishtirokchi')
    const created = await createEmployeeFn(input())
    expect(created.status).toBe('PENDING')
    expect(created.roles).toEqual(['ORG_EMPLOYEE'])
    expect(created.phone).toBe('+998901234567')
    expect(created.email).toBe('o.yusupov@example.uz')
    expect(created.document?.name).toBe('buyruq.pdf')
    expect(created.submittedBy?.id).toBe('u-tashkilot')

    expect(apiErrorCode(await fail(loginFn({ username: 'olim', password: 'Olim@2026' })))).toBe('USER_PENDING')

    await as('admin')
    const approved = await decideEmployeeFn(created.id, { decision: 'APPROVE' })
    expect(approved.status).toBe('ACTIVE')
    expect(approved.decidedBy?.id).toBe('u-admin')
    // node'da axios blob o'rniga Buffer qaytaradi — String() ikkalasida ham mazmunni beradi
    expect(String(await downloadEmployeeDocumentFn(created.id))).toBe('buyruq')

    await as('olim')
    expect(tokenStorage.getAccess()).toBeTruthy()
  })

  it("noto'g'ri maydonlar, hujjatsiz yuborish va band login rad etiladi", async () => {
    await as('ishtirokchi')
    const bad = await fail(
      createEmployeeFn(input({ phone: '123', email: 'x', username: '1a', password: 'short', document: undefined })),
    )
    expect(apiErrorCode(bad)).toBe('VALIDATION_FAILED')
    expect(apiFieldErrors(bad)).toMatchObject({
      phone: ['INVALID_PHONE'],
      email: ['INVALID_EMAIL'],
      username: ['INVALID_USERNAME'],
      password: ['WEAK_PASSWORD'],
      document: ['REQUIRED'],
    })

    const exe = await fail(createEmployeeFn(input({ document: new File(['x'], 'a.exe') })))
    expect(apiFieldErrors(exe)).toMatchObject({ document: ['FILE_TYPE_NOT_ALLOWED'] })

    const taken = await fail(createEmployeeFn(input({ username: 'xodim' })))
    expect(apiErrorCode(taken)).toBe('USERNAME_TAKEN')
  })

  it("rad etish sababsiz bo'lmaydi; rad etilganini admin tuzatib qayta yuboradi", async () => {
    await as('admin')
    expect(apiErrorCode(await fail(decideEmployeeFn('u-aziz', { decision: 'REJECT' })))).toBe('COMMENT_REQUIRED')
    const rejected = await decideEmployeeFn('u-aziz', { decision: 'REJECT', comment: 'Buyruq imzolanmagan' })
    expect(rejected.status).toBe('REJECTED')
    expect(rejected.rejectReason).toBe('Buyruq imzolanmagan')
    // Qaror faqat kutayotganlarga
    expect(apiErrorCode(await fail(decideEmployeeFn('u-aziz', { decision: 'APPROVE' })))).toBe('INVALID_TRANSITION')
    expect(apiErrorCode(await fail(loginFn({ username: 'aziz', password: 'Aziz@2026' })))).toBe('USER_REJECTED')

    await as('ishtirokchi')
    // Hujjat va parol berilmasa eskisi saqlanadi
    const resent = await updateEmployeeFn('u-aziz', input({ username: 'aziz', password: '', document: undefined }))
    expect(resent.status).toBe('PENDING')
    expect(resent.rejectReason).toBeNull()
    expect(resent.decidedAt).toBeNull()
    expect(resent.document?.name).toBe('Buyruq_45-K.pdf')
  })

  it("admin faol xodimni tahrirlay olmaydi, boshqa tashkilotnikini umuman ko'rmaydi", async () => {
    await as('ishtirokchi')
    const active = await fail(updateEmployeeFn('u-xodim', input({ username: 'xodim' })))
    expect(apiErrorCode(active)).toBe('EMPLOYEE_NOT_EDITABLE')
    const foreign = await fail(updateEmployeeFn('u-javlon', input({ username: 'javlon' })))
    expect(apiErrorCode(foreign)).toBe('NOT_FOUND')
  })

  it('Markaz xodim yarata olmaydi, admin qaror qabul qila olmaydi', async () => {
    await as('admin')
    expect(apiErrorCode(await fail(createEmployeeFn(input())))).toBe('FORBIDDEN')
    await as('ishtirokchi')
    expect(apiErrorCode(await fail(decideEmployeeFn('u-aziz', { decision: 'APPROVE' })))).toBe('FORBIDDEN')
  })
})
