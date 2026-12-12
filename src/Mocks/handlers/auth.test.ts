/**
 * Integratsiya: haqiqiy axiosInstance (interceptorlar bilan) ↔ MSW handlerlar ↔ IndexedDB.
 * Shartnoma shu test bilan qotiriladi — haqiqiy backend ulanganda ham shu xatti-harakat kutiladi.
 */
import { setupServer } from 'msw/node'

import { apiErrorCode } from '@/Api/apiError'
import { getAccessFn, getMeFn, loginFn } from '@/Api/auth/authService'
import { tokenStorage } from '@/Api/auth/tokenStorage'
import { getLayerCatalogFn } from '@/Api/references/referencesService'
import { db } from '@/Mocks/db'

import { handlers } from '.'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(async () => {
  tokenStorage.clear()
  await db.reset()
})
afterAll(() => server.close())

async function signIn(username: string, password: string) {
  const tokens = await loginFn({ username, password })
  tokenStorage.set(tokens.accessToken, tokens.refreshToken)
}

describe('mock auth', () => {
  it("noto'g'ri parolda INVALID_CREDENTIALS", async () => {
    const error = await loginFn({ username: 'markaz', password: 'xato' }).catch((e: unknown) => e)
    expect(apiErrorCode(error)).toBe('INVALID_CREDENTIALS')
  })

  it('kirgandan keyin foydalanuvchi va ruxsatlari qaytadi', async () => {
    await signIn('ishtirokchi', 'Ishtirokchi@2026')
    const me = await getMeFn()
    expect(me.organization.type).toBe('PROJECT_ORG')
    const access = await getAccessFn()
    expect(access.roles).toEqual(['ORG_ADMIN'])
    expect(access.permissions).toContain('EMPLOYEE_MANAGE')
    expect(access.permissions).not.toContain('APPLICATION_REVIEW')
  })

  it("access token eskirsa refresh bilan so'rov qayta yuboriladi", async () => {
    await signIn('gis', 'Gis@2026')
    const sessions = await db.all('sessions')
    await db.save(
      'sessions',
      sessions.map((s) => ({ ...s, accessExpiresAt: 0 })),
    )
    const oldAccess = tokenStorage.getAccess()

    const access = await getAccessFn()

    expect(access.roles).toEqual(['GIS_SPECIALIST'])
    expect(tokenStorage.getAccess()).not.toBe(oldAccess)
  })

  it("ma'lumotnoma lotin tilida qaytadi (uz)", async () => {
    await signIn('markaz', 'Markaz@2026')
    const catalog = await getLayerCatalogFn()
    const funksiya = catalog.layers.find((l) => l.name === 'Funksiya')
    expect(funksiya?.title).not.toMatch(/[а-яўқғҳ]/i)
  })
})
