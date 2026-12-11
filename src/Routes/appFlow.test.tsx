/**
 * Haqiqiy marshrutlar + guardlar + axios + MSW handlerlar: foydalanuvchi ko'radigan oqim.
 * react-i18next test setup'da mock — matnlar o'rniga tarjima kalitlari chiqadi.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { tokenStorage } from '@/Api/auth/tokenStorage'
import { TooltipProvider } from '@/Components/ui/tooltip'
import { db } from '@/Mocks/db'
import { handlers } from '@/Mocks/handlers'

import { paths } from './paths'
import { appRoutes } from './router'

// ArcGIS jsdom'da ishlamaydi (WebGL) va og'ir — xarita bu testlarning mavzusi emas
vi.mock('@/Features/map/BoundaryMap', () => ({ default: () => <div data-testid="boundary-map" /> }))

const server = setupServer(...handlers)
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(async () => {
  tokenStorage.clear()
  await db.reset()
})
afterAll(() => server.close())

function renderAt(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <RouterProvider router={router} />
      </TooltipProvider>
    </QueryClientProvider>,
  )
  return router
}

async function signIn(username: string, password: string) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('auth.username'), username)
  await user.type(screen.getByLabelText('auth.password'), password)
  await user.click(screen.getByRole('button', { name: 'auth.submit' }))
}

describe('ilova oqimi', () => {
  it("kirmagan foydalanuvchi login'ga, kirgach so'ragan sahifasiga qaytadi", async () => {
    const router = renderAt(`${paths.references}?tab=soato`)
    expect(await screen.findByText('auth.title')).toBeInTheDocument()

    await signIn('markaz', 'Markaz@2026')

    expect(await screen.findByRole('heading', { name: 'references.title' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(paths.references)
    expect(router.state.location.search).toBe('?tab=soato')
    expect(await screen.findByText('Olmazor tumani')).toBeInTheDocument()
  })

  it("noto'g'ri parolda forma ostida xato chiqadi", async () => {
    renderAt(paths.signIn)
    await signIn('markaz', 'xato')
    expect(await screen.findByText('errors.INVALID_CREDENTIALS')).toBeInTheDocument()
  })

  it("ruxsati yo'q bo'limda 'Ruxsat yo'q' ko'rinadi, menyuda esa u bo'lim yo'q", async () => {
    renderAt(paths.organizations)
    await signIn('tashkilot', 'Tashkilot@2026')

    expect(await screen.findByText('errors.forbiddenTitle')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'nav.organizations' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'nav.employees' })).toBeInTheDocument()
  })

  it("tashkilot o'z arizalarini ko'radi; qaytarilgan arizada sabab ko'rinadi", async () => {
    renderAt(paths.applications)
    await signIn('xodim', 'Xodim@2026')

    expect(await screen.findByText('A-2026-0002')).toBeInTheDocument()
    expect(screen.queryByText('A-2026-0005')).not.toBeInTheDocument()

    await userEvent.setup().click(screen.getByText('A-2026-0002'))
    // Sabab ogohlantirishda ham, tarixda ham
    expect(await screen.findAllByText(/312-Q/)).toHaveLength(2)
    expect(screen.getByText('applications.returnReason')).toBeInTheDocument()
  })

  it("yangi ariza: bo'sh forma yuborilmaydi, majburiy maydonlar belgilanadi", async () => {
    renderAt(paths.applicationNew)
    await signIn('xodim', 'Xodim@2026')

    await userEvent.setup().click(await screen.findByRole('button', { name: 'wizard.createAndNext' }))
    expect(await screen.findAllByText('validation.required')).toHaveLength(5)
  })

  it('Markaz yangi ariza yarata olmaydi', async () => {
    renderAt(paths.applications)
    await signIn('markaz', 'Markaz@2026')
    expect(await screen.findByText('A-2026-0005')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'applications.new' })).not.toBeInTheDocument()
  })
})
