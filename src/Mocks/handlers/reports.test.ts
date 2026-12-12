// @vitest-environment node
/** Yig'ma hisobot shartnomasi: kim oladi, jamlar bir-biriga mosmi, noto'g'ri davr */
import { setupServer } from 'msw/node'

import { apiErrorCode, apiFieldErrors } from '@/Api/apiError'
import { loginFn } from '@/Api/auth/authService'
import { tokenStorage } from '@/Api/auth/tokenStorage'
import { getConsolidatedReportFn } from '@/Api/reports/reportService'
import { db } from '@/Mocks/db'
import { setupNodeApiEnv } from '@/test/nodeEnv'

import { handlers } from '.'

setupNodeApiEnv()
const server = setupServer(...handlers)
beforeAll(() => {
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

async function as(username: string, password = `${username[0].toUpperCase()}${username.slice(1)}@2026`) {
  const t = await loginFn({ username, password })
  tokenStorage.set(t.accessToken, t.refreshToken)
}
const fail = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => e,
  )
const sum = <T>(rows: T[], pick: (r: T) => number) => rows.reduce((s, r) => s + pick(r), 0)

describe('reports API', () => {
  it("faqat REPORT_READ: rahbar va Markaz oladi, tashkilot va kuzatuvchi — yo'q", async () => {
    for (const user of ['tashkilot', 'xodim', 'kuzatuvchi', 'gis']) {
      await as(user)
      expect(apiErrorCode(await fail(getConsolidatedReportFn({ period: '2026-11' }))), user).toBe('FORBIDDEN')
    }
    await as('markaz')
    const center = await getConsolidatedReportFn({ period: '2026-11' })
    await as('rahbar')
    const leader = await getConsolidatedReportFn({ period: '2026-11' })
    expect(leader.current).toEqual(center.current)
  })

  it("kesimlar jami umumiy ko'rsatkichlarga teng", async () => {
    await as('rahbar')
    const r = await getConsolidatedReportFn({ period: '2026-Q4' })
    expect(r).toMatchObject({ from: '2026-10-01', to: '2026-12-11', complete: false })
    expect(r.current.received).toBeGreaterThan(20)

    // Har bir ariza bitta viloyatda va bitta tashkilotda — yig'indilar umumiyga teng
    for (const key of ['received', 'registered', 'returned', 'published'] as const) {
      expect(
        sum(r.regions, (x) => x[key]),
        key,
      ).toBe(r.current[key])
      expect(
        sum(r.organizations, (x) => x[key]),
        key,
      ).toBe(r.current[key])
    }
    expect(sum(r.regions, (x) => x.registryTotal)).toBe(r.registryTotal)
    expect(sum(r.documentTypes, (x) => x.registryTotal)).toBe(r.registryTotal)
    expect(sum(r.regions, (x) => x.violations)).toBe(r.violations.length)
    expect(r.violations.every((v) => v.days > v.normDays)).toBe(true)
    expect(r.stages.map((s) => s.stage)).toContain('EMPLOYEE_APPROVAL')
  })

  it('reyestr jamlanmasi davr oxiriga: oktyabr oxiri + noyabrda joylanganlar', async () => {
    await as('rahbar')
    const nov = await getConsolidatedReportFn({ period: '2026-11' })
    const oct = await getConsolidatedReportFn({ period: '2026-10' })
    expect(nov.complete).toBe(true)
    // Demo ma'lumotda qayta joylash (o'zgartirish) yo'q — har bir PUBLISH reyestrga yangi hujjat
    expect(nov.registryTotal).toBe(oct.registryTotal + nov.current.published)
  })

  it("noto'g'ri, kelajakdagi va tizimgacha bo'lgan davr rad etiladi", async () => {
    await as('rahbar')
    for (const period of ['2027-01', '2025-12', '2026-13', '']) {
      const e = await fail(getConsolidatedReportFn({ period }))
      expect(apiErrorCode(e), period).toBe('VALIDATION_FAILED')
      expect(apiFieldErrors(e).period).toEqual(['INVALID_PERIOD'])
    }
  })
})
