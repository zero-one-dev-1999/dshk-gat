/** Tashkilotlar ro'yxati: faqat barcha tashkilotlar bilan ishlaydiganlarga */
import { setupServer } from 'msw/node'

import { apiErrorCode } from '@/Api/apiError'
import { loginFn } from '@/Api/auth/authService'
import { tokenStorage } from '@/Api/auth/tokenStorage'
import { getOrganizationsFn } from '@/Api/organizations/organizationsService'
import { db } from '@/Mocks/db'

import { handlers } from '.'

const server = setupServer(...handlers)
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(async () => {
  tokenStorage.clear()
  await db.reset()
})
afterAll(() => server.close())

async function as(username: string, password: string) {
  const t = await loginFn({ username, password })
  tokenStorage.set(t.accessToken, t.refreshToken)
}

describe('tashkilotlar API', () => {
  it("Markaz loyiha tashkilotlarini nom bo'yicha oladi", async () => {
    await as('admin', 'Admin@2026')
    const orgs = await getOrganizationsFn({ type: 'PROJECT_ORG' })
    expect(orgs.map((o) => o.id)).toEqual(['org-hududloyiha', 'org-shaharloyiha'])
  })

  it("tashkilot admini boshqa tashkilotlar ro'yxatini ololmaydi", async () => {
    await as('tashkilot', 'Tashkilot@2026')
    const error = await getOrganizationsFn({}).catch((e: unknown) => e)
    expect(apiErrorCode(error)).toBe('FORBIDDEN')
  })
})
