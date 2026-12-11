// @vitest-environment node
/** Arizalar API shartnomasi: haqiqiy service funksiyalari ↔ MSW ↔ IndexedDB */
import { setupServer } from 'msw/node'

import { apiErrorCode, apiFieldErrors } from '@/Api/apiError'
import {
  applicationActionFn,
  createApplicationFn,
  deleteApplicationFn,
  getApplicationFn,
  getApplicationsFn,
  getApplicationStatsFn,
  updateApplicationFn,
  uploadApplicationFileFn,
} from '@/Api/applications/applicationsService'
import type { BoundaryGeometry, FileKind } from '@/Api/applications/types'
import { loginFn } from '@/Api/auth/authService'
import { tokenStorage } from '@/Api/auth/tokenStorage'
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

const boundary: BoundaryGeometry = {
  type: 'MultiPolygon' as const,
  coordinates: [
    [
      [
        [69.2, 41.35],
        [69.21, 41.35],
        [69.21, 41.36],
        [69.2, 41.35],
      ],
    ],
  ],
}

describe('arizalar API', () => {
  it("tashkilot o'z arizalarini ko'radi, boshqa tashkilotnikini yo'q", async () => {
    await as('xodim')
    const page = await getApplicationsFn({})
    expect(page.items.length).toBeGreaterThan(0)
    expect(page.items.every((a) => a.organization.id === 'org-shaharloyiha')).toBe(true)
    expect(apiErrorCode(await fail(getApplicationFn('app-0005')))).toBe('NOT_FOUND')
  })

  it("Markaz boshqalarning qoralamasini ko'rmaydi", async () => {
    await as('markaz')
    const { items } = await getApplicationsFn({ size: 100 })
    expect(items.some((a) => a.status === 'DRAFT')).toBe(false)
    expect(items.some((a) => a.id === 'app-0005')).toBe(true)
  })

  it("qoralama → to'liq bo'lmasa yuborilmaydi → to'ldirib yuboriladi", async () => {
    await as('xodim')
    const draft = await createApplicationFn({ documentName: 'Test reja', documentTypeCode: 'БР' })
    expect(draft.status).toBe('DRAFT')
    expect(draft.number).toMatch(/^A-\d{4}-\d{4}$/)

    const incomplete = await fail(applicationActionFn(draft.id, { action: 'SUBMIT' }))
    expect(apiErrorCode(incomplete)).toBe('SUBMIT_INCOMPLETE')
    expect(apiFieldErrors(incomplete).missing).toContain('BOUNDARY')

    await updateApplicationFn(draft.id, {
      soatoCode: '1726280',
      approvedAt: '2026-12-01',
      decisionNumber: '15',
      boundary,
    })
    for (const kind of ['MAIN_DRAWING', 'EXPLANATORY_NOTE', 'APPROVAL_DOCUMENT'] as FileKind[]) {
      await uploadApplicationFileFn(draft.id, kind, new File(['%PDF'], `${kind}.pdf`, { type: 'application/pdf' }))
    }
    const submitted = await applicationActionFn(draft.id, { action: 'SUBMIT' })
    expect(submitted.status).toBe('SUBMITTED')
    expect(submitted.boundaryAreaHa).toBeGreaterThan(0)
    expect(submitted.history.map((h) => h.action)).toEqual(['CREATE', 'SUBMIT'])

    // Yuborilgandan keyin tahrirlab ham, o'chirib ham bo'lmaydi
    expect(apiErrorCode(await fail(updateApplicationFn(draft.id, { decisionNumber: '16' })))).toBe(
      'APPLICATION_NOT_EDITABLE',
    )
    expect(apiErrorCode(await fail(deleteApplicationFn(draft.id)))).toBe('APPLICATION_NOT_DELETABLE')
  })

  it("noto'g'ri qiymatlar maydon xatosi bilan qaytadi", async () => {
    await as('xodim')
    const error = await fail(
      createApplicationFn({
        documentTypeCode: 'XX',
        approvedAt: '2999-01-01',
        boundary: { ...boundary, coordinates: [] },
      }),
    )
    expect(apiErrorCode(error)).toBe('VALIDATION_FAILED')
    expect(apiFieldErrors(error)).toEqual({
      documentTypeCode: ['UNKNOWN_DOCUMENT_TYPE'],
      approvedAt: ['FUTURE_DATE'],
      boundary: ['NO_POLYGON'],
    })
  })

  it('ruxsat etilmagan fayl turi rad etiladi', async () => {
    await as('xodim')
    const draft = await createApplicationFn({})
    const error = await fail(uploadApplicationFileFn(draft.id, 'APPROVAL_DOCUMENT', new File(['x'], 'qaror.exe')))
    expect(apiErrorCode(error)).toBe('FILE_TYPE_NOT_ALLOWED')
  })

  it("qaytarishda izoh va Nizom bo'yicha sabab majburiy; Markaz qaytargach tashkilot yana tahrirlay oladi", async () => {
    await as('markaz')
    expect(apiErrorCode(await fail(applicationActionFn('app-0003', { action: 'RETURN' })))).toBe('COMMENT_REQUIRED')
    const noReason = await fail(applicationActionFn('app-0003', { action: 'RETURN', comment: "Chizma o'qilmaydi" }))
    expect(apiErrorCode(noReason)).toBe('REASON_REQUIRED')
    expect(apiFieldErrors(noReason).reasons).toEqual(['REQUIRED'])

    const returned = await applicationActionFn('app-0003', {
      action: 'RETURN',
      comment: "Chizma o'qilmaydi",
      reasons: ['NOT_COMPLIANT', 'INCOMPLETE'],
    })
    expect(returned.status).toBe('RETURNED')
    // Nizomdagi tartibda saqlanadi
    expect(returned.history.at(-1)?.reasons).toEqual(['INCOMPLETE', 'NOT_COMPLIANT'])

    tokenStorage.clear()
    await as('xodim')
    const updated = await updateApplicationFn('app-0003', { decisionNumber: '88-MR/1' })
    expect(updated.decisionNumber).toBe('88-MR/1')
  })

  it("Markaz qabul qilganda (ACCEPT) 3-ilova bo'yicha ID beriladi", async () => {
    await as('markaz')
    const accepted = await applicationActionFn('app-0003', { action: 'ACCEPT' })
    expect(accepted.status).toBe('IN_GIS')
    expect(accepted.documentId).toBe(`МР–1726266–${new Date().getFullYear()}–0001`)
  })

  it("ID GIS qaytargach qayta qabul qilishda ham, yuklashda ham o'zgarmaydi", async () => {
    await as('gis')
    await applicationActionFn('app-0005', { action: 'GIS_RETURN', comment: 'Chegara kesishadi' })
    tokenStorage.clear()
    await as('markaz')
    const accepted = await applicationActionFn('app-0005', { action: 'ACCEPT' })
    expect(accepted.documentId).toBe('БР–1733401–2026–0001')

    tokenStorage.clear()
    await as('gis')
    await applicationActionFn('app-0005', { action: 'GIS_APPROVE' })
    tokenStorage.clear()
    await as('markaz')
    const published = await applicationActionFn('app-0005', { action: 'PUBLISH' })
    expect(published.status).toBe('PUBLISHED')
    expect(published.documentId).toBe('БР–1733401–2026–0001')
  })

  it('navbat: eng uzoq kutayotgan ariza tepada', async () => {
    await as('markaz')
    const { items } = await getApplicationsFn({ status: 'SUBMITTED', sort: 'waiting' })
    expect(items.map((a) => a.number)).toEqual(['A-2026-0006', 'A-2026-0003'])
  })

  it("statistika foydalanuvchi ko'radigan arizalar bo'yicha hisoblanadi", async () => {
    await as('markaz')
    const stats = await getApplicationStatsFn()
    expect(stats.byStatus.SUBMITTED).toBe(2)
    expect(stats.byStatus.GIS_RETURNED).toBe(1)
    expect(stats.byStatus.APPROVED).toBe(1)
    // Boshqa tashkilotning qoralamasi Markazga ko'rinmaydi
    expect(stats.byStatus.DRAFT).toBe(0)

    tokenStorage.clear()
    await as('xodim')
    const own = await getApplicationStatsFn()
    expect(own.byStatus.DRAFT).toBe(1)
    expect(own.byStatus.APPROVED).toBe(0)
  })
})
