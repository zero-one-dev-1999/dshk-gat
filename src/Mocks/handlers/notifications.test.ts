// @vitest-environment node
/** Bildirishnomalar shartnomasi: kim qaysi voqeadan xabar oladi, o'qilgan belgisi, muddat ogohlantirishi */
import { setupServer } from 'msw/node'

import { apiErrorCode } from '@/Api/apiError'
import { applicationActionFn } from '@/Api/applications/applicationsService'
import { loginFn } from '@/Api/auth/authService'
import { tokenStorage } from '@/Api/auth/tokenStorage'
import { createEmployeeFn, decideEmployeeFn } from '@/Api/employees/employeesService'
import {
  getNotificationsFn,
  markAllNotificationsReadFn,
  markNotificationReadFn,
} from '@/Api/notifications/notificationsService'
import { db } from '@/Mocks/db'
import { setupNodeApiEnv } from '@/test/nodeEnv'

import { handlers } from '.'

setupNodeApiEnv()
const server = setupServer(...handlers)
beforeAll(() => {
  // Muddatlar "bugun" ga bog'liq — demo ma'lumotlar sanasi bilan bir xil kun. Faqat Date soxtalashtiriladi
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-11T09:00:00Z'))
  server.listen({ onUnhandledFrame: 'error' })
})
beforeEach(async () => {
  tokenStorage.clear()
  await db.reset()
})
afterAll(() => {
  server.close()
  vi.useRealTimers()
})

async function as(username: string) {
  const password = `${username[0].toUpperCase()}${username.slice(1)}@2026`
  const t = await loginFn({ username, password })
  tokenStorage.set(t.accessToken, t.refreshToken)
}
const fail = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => e,
  )
const types = async () => (await getNotificationsFn({ size: 100 })).items.map((n) => `${n.type}:${n.target.id}`)

describe('bildirishnomalar API', () => {
  it("har kim o'z navbati va tashkilotiga tegishli xabarlarni ko'radi", async () => {
    await as('markaz')
    const center = await types()
    expect(center).toContain('APPLICATION_SUBMITTED:app-0006')
    expect(center).toContain('APPLICATION_GIS_RETURNED:app-0007')
    // Farg'ona arizasi 3 ish kunidan beri kutmoqda
    expect(center).toContain('DEADLINE_OVERDUE:app-0006')

    await as('xodim')
    const org = await types()
    expect(org).toContain('APPLICATION_RETURNED:app-0002')
    expect(org.some((x) => x.endsWith('app-0006'))).toBe(false)

    await as('admin')
    expect(await types()).toEqual(expect.arrayContaining(['EMPLOYEE_SUBMITTED:u-aziz', 'EMPLOYEE_SUBMITTED:u-javlon']))
  })

  it('muddat ogohlantirishi takrorlanmaydi', async () => {
    await as('markaz')
    const first = (await getNotificationsFn({ size: 100 })).total
    expect((await getNotificationsFn({ size: 100 })).total).toBe(first)
  })

  it("Markaz qaytarsa — tashkilotning barcha xodimlari xabar oladi, Markazning o'zi emas", async () => {
    await as('markaz')
    const before = (await getNotificationsFn({ size: 100 })).total
    await applicationActionFn('app-0003', { action: 'RETURN', comment: 'Chizma yo‘q', reasons: ['INCOMPLETE'] })
    expect((await getNotificationsFn({ size: 100 })).total).toBe(before)

    for (const u of ['ishtirokchi', 'xodim']) {
      await as(u)
      const { items } = await getNotificationsFn({ unread: true })
      expect(items[0]).toMatchObject({
        type: 'APPLICATION_RETURNED',
        target: { kind: 'APPLICATION', id: 'app-0003' },
        params: { actor: 'Dilnoza Ergasheva', comment: 'Chizma yo‘q' },
        readAt: null,
      })
    }
  })

  it('xodim yuborilsa tasdiqlovchiga, qaror qilinsa tashkilot adminiga xabar boradi', async () => {
    await as('ishtirokchi')
    const created = await createEmployeeFn({
      fullName: 'Olim Yusupov',
      position: 'Muhandis',
      phone: '901234567',
      email: 'olim@example.uz',
      username: 'olim',
      password: 'Olim@2026',
      document: new File(['x'], 'buyruq.pdf', { type: 'application/pdf' }),
    })
    await as('admin')
    expect((await getNotificationsFn({})).items[0]).toMatchObject({
      type: 'EMPLOYEE_SUBMITTED',
      target: { kind: 'EMPLOYEE', id: created.id, status: 'PENDING' },
    })
    await decideEmployeeFn(created.id, { decision: 'APPROVE' })

    await as('ishtirokchi')
    expect((await getNotificationsFn({})).items[0]).toMatchObject({
      type: 'EMPLOYEE_APPROVED',
      params: { employee: 'Olim Yusupov' },
    })
  })

  it("o'qilgan belgisi: bittasi, hammasi; boshqaning xabari — 404", async () => {
    await as('markaz')
    const page = await getNotificationsFn({ unread: true })
    expect(page.unread).toBeGreaterThan(1)
    await markNotificationReadFn(page.items[0].id)
    expect((await getNotificationsFn({})).unread).toBe(page.unread - 1)

    await as('xodim')
    expect(apiErrorCode(await fail(markNotificationReadFn(page.items[1].id)))).toBe('NOT_FOUND')
    await markAllNotificationsReadFn()
    expect((await getNotificationsFn({ unread: true })).items).toEqual([])
  })
})
