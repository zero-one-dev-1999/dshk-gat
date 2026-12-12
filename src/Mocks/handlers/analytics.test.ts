// @vitest-environment node
/** Tahliliy ko'rsatkichlar shartnomasi: kim nimani ko'radi va filtrlar */
import { setupServer } from 'msw/node'

import { getAnalyticsSummaryFn } from '@/Api/analytics/analyticsService'
import { apiErrorCode, apiFieldErrors } from '@/Api/apiError'
import { loginFn } from '@/Api/auth/authService'
import { tokenStorage } from '@/Api/auth/tokenStorage'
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

const YEAR = { from: '2026-01-01', to: '2026-12-11' }
const stagesOf = (s: Awaited<ReturnType<typeof getAnalyticsSummaryFn>>) => s.stages.map((x) => x.stage)

describe('analytics API', () => {
  it("Markaz hammasini, tashkilot faqat o'zini ko'radi; tashkilotlar kesimi — hisobot ruxsati bilan", async () => {
    await as('markaz')
    const center = await getAnalyticsSummaryFn(YEAR)
    await as('tashkilot')
    const org = await getAnalyticsSummaryFn(YEAR)
    await as('rahbar')
    const leader = await getAnalyticsSummaryFn(YEAR)

    expect(org.current.received).toBeGreaterThan(0)
    expect(org.current.received).toBeLessThan(center.current.received)
    expect(leader.current).toEqual(center.current)

    // Yig'ma hisobotni Markaz tuzadi (Nizom 10-band) — REPORT_READ unda ham bor
    expect(center.organizations).not.toBeNull()
    expect(org.organizations).toBeNull()
    expect(leader.organizations?.map((o) => o.id)).toContain('org-shaharloyiha')
    // Diagramma uchun hajm bor: yil oylab (tizim ishga tushgan avgustdan), hisobga olinganlar yuzdan ortiq
    expect(leader.granularity).toBe('month')
    expect(leader.trend[0].start).toBe('2026-08-01')
    expect(leader.current.registered).toBeGreaterThan(100)
  })

  it("kuzatuvchi ko'ra oladi, lekin tashkilotlar kesimi va xodimlar bosqichisiz", async () => {
    await as('kuzatuvchi')
    const s = await getAnalyticsSummaryFn(YEAR)
    expect(s.current.received).toBeGreaterThan(0)
    expect(s.organizations).toBeNull()
    expect(stagesOf(s)).not.toContain('EMPLOYEE_APPROVAL')
  })

  it("xodim tasdig'i bosqichi xodimlar bilan ishlaydiganlarga (Nizom 21-band)", async () => {
    for (const [user, visible] of [
      ['admin', true],
      ['rahbar', true],
      ['tashkilot', true],
      ['markaz', true],
      ['xodim', false],
    ] as const) {
      await as(user)
      expect(stagesOf(await getAnalyticsSummaryFn(YEAR)).includes('EMPLOYEE_APPROVAL'), user).toBe(visible)
    }
  })

  it('viloyat filtri; noto`g`ri davr va viloyat rad etiladi', async () => {
    await as('rahbar')
    const all = await getAnalyticsSummaryFn(YEAR)
    const tashkent = await getAnalyticsSummaryFn({ ...YEAR, regionCode: '1726' })
    expect(tashkent.regions.map((r) => r.code)).toEqual(['1726'])
    expect(tashkent.current.received).toBe(all.regions.find((r) => r.code === '1726')!.received)
    expect(tashkent.current.received).toBeLessThan(all.current.received)

    const badRange = await fail(getAnalyticsSummaryFn({ from: '2026-12-11', to: '2026-01-01' }))
    expect(apiErrorCode(badRange)).toBe('VALIDATION_FAILED')
    expect(apiFieldErrors(badRange).from).toEqual(['INVALID_RANGE'])
    const badRegion = await fail(getAnalyticsSummaryFn({ ...YEAR, regionCode: '9999' }))
    expect(apiFieldErrors(badRegion).regionCode).toEqual(['UNKNOWN_SOATO'])
  })
})
