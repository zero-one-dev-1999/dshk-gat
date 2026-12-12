/**
 * Haqiqiy marshrutlar + guardlar + axios + MSW handlerlar: foydalanuvchi ko'radigan oqim.
 * react-i18next test setup'da mock — matnlar o'rniga tarjima kalitlari chiqadi.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { tokenStorage } from '@/Api/auth/tokenStorage'
import { TooltipProvider } from '@/Components/ui/tooltip'
import { db } from '@/Mocks/db'
import { handlers } from '@/Mocks/handlers'

import { applicationEditPath, applicationPath, paths } from './paths'
import { appRoutes } from './router'

// ArcGIS jsdom'da ishlamaydi (WebGL) va og'ir — xarita bu testlarning mavzusi emas
vi.mock('@/Features/map/BoundaryMap', () => ({ default: () => <div data-testid="boundary-map" /> }))

const server = setupServer(...handlers)
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(async () => {
  tokenStorage.clear()
  localStorage.clear()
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
    await signIn('ishtirokchi', 'Ishtirokchi@2026')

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

  it("xodim qoralamani ustada o'chiradi — u ro'yxatdan yo'qoladi; qaytarilgan arizada tugma yo'q", async () => {
    const router = renderAt(applicationEditPath('app-0004', 2))
    await signIn('xodim', 'Xodim@2026')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'applications.delete' }))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'applications.delete' }),
    )

    await waitFor(() => expect(router.state.location.pathname).toBe(paths.applications))
    expect(await screen.findByText('A-2026-0002')).toBeInTheDocument()
    expect(screen.queryByText('A-2026-0004')).not.toBeInTheDocument()

    // Qaytarilgan ariza tarixi bor — o'chirilmaydi
    await router.navigate(applicationPath('app-0002'))
    expect(await screen.findAllByText(/312-Q/)).toHaveLength(2)
    expect(screen.queryByRole('button', { name: 'applications.delete' })).not.toBeInTheDocument()
  })

  it('Markaz yangi ariza yarata olmaydi', async () => {
    renderAt(paths.applications)
    await signIn('markaz', 'Markaz@2026')
    // Ro'yxat oxirgi o'zgarish bo'yicha — eng yangisi tepada
    expect(await screen.findByText('A-2026-0007')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'applications.new' })).not.toBeInTheDocument()
  })

  it("Markaz: hamma band mos bo'lmaguncha qabul qilib bo'lmaydi; qabul qilingan ariza navbatdan chiqadi", async () => {
    const user = userEvent.setup()
    renderAt(paths.review)
    await signIn('markaz', 'Markaz@2026')

    expect(await screen.findByText('A-2026-0006')).toBeInTheDocument()
    await user.click(screen.getByText('A-2026-0003'))
    expect(await screen.findByText('review.checklist.title')).toBeInTheDocument()

    const accept = screen.getByRole('button', { name: 'actions.ACCEPT.confirm' })
    expect(accept).toBeDisabled()
    for (const b of screen.getAllByRole('button', { name: 'review.mark.ok' })) await user.click(b)
    expect(accept).toBeEnabled()

    await user.click(accept)
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'actions.ACCEPT.confirm' }))

    // Navbatga qaytadi; qabul qilingan ariza endi GIS'da
    expect(await screen.findByText('A-2026-0006')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('A-2026-0003')).not.toBeInTheDocument())
  })

  it("Markaz: kamchilik belgilangan band qaytarish dialogida sabab sifatida tanlangan bo'ladi", async () => {
    const user = userEvent.setup()
    renderAt(paths.review)
    await signIn('markaz', 'Markaz@2026')

    await user.click(await screen.findByText('A-2026-0003'))
    const mismatch = await screen.findByRole('group', { name: 'review.criteria.MISMATCH.title' })
    await user.click(within(mismatch).getByRole('button', { name: 'review.mark.issue' }))
    // Bitta kamchilik yetarli — qolgan bandlarni belgilash shart emas
    expect(screen.getByRole('button', { name: 'actions.ACCEPT.confirm' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'actions.RETURN.confirm' }))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('checkbox', { name: 'returnReasons.MISMATCH' })).toBeChecked()
    expect(within(dialog).getByRole('checkbox', { name: 'returnReasons.INCOMPLETE' })).not.toBeChecked()

    // Izohsiz yuborilmaydi
    await user.click(within(dialog).getByRole('button', { name: 'actions.RETURN.confirm' }))
    expect(await within(dialog).findByText('errors.COMMENT_REQUIRED')).toBeInTheDocument()

    await user.type(within(dialog).getByLabelText(/actions.comment/), 'Qaror raqami chizmadagidan farq qiladi')
    await user.click(within(dialog).getByRole('button', { name: 'actions.RETURN.confirm' }))
    await waitFor(() => expect(screen.queryByText('A-2026-0003')).not.toBeInTheDocument())
  })

  it("Markaz ariza sahifasida amal tugmalari o'rniga ko'rib chiqishga havola ko'radi", async () => {
    renderAt('/applications/app-0007')
    await signIn('markaz', 'Markaz@2026')
    expect(await screen.findByRole('link', { name: 'review.open' })).toHaveAttribute('href', '/review/app-0007')
    expect(screen.queryByRole('button', { name: 'actions.RESEND.confirm' })).not.toBeInTheDocument()
  })

  it("Markaz: belgilar boshqa sahifaga o'tib qaytganda saqlanadi; fayl shu sahifada ochiladi", async () => {
    const user = userEvent.setup()
    renderAt('/review/app-0003')
    await signIn('markaz', 'Markaz@2026')

    const group = (reason: string) => screen.findByRole('group', { name: `review.criteria.${reason}.title` })
    await user.click(within(await group('INCOMPLETE')).getByRole('button', { name: 'review.mark.ok' }))
    await user.click(within(await group('MISMATCH')).getByRole('button', { name: 'review.mark.issue' }))

    // Ariza sahifasiga o'tib, qaytamiz
    await user.click(screen.getByRole('link', { name: 'review.openDetail' }))
    await user.click(await screen.findByRole('link', { name: 'review.open' }))

    expect(within(await group('INCOMPLETE')).getByRole('button', { name: 'review.mark.ok' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(within(await group('MISMATCH')).getByRole('button', { name: 'review.mark.issue' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    // Dalil: tasdiqlovchi hujjat band yonidan ochiladi
    const evidence = (await screen.findAllByRole('button', { name: 'fileKinds.APPROVAL_DOCUMENT' }))[0]
    await user.click(evidence)
    const dialog = await screen.findByRole('dialog')
    // Mazmun jsdom'da tekshirilmaydi: MSW Blob'i jsdom Blob'iga to'g'ri o'tmaydi (brauzerda muammo yo'q)
    expect(within(dialog).getByRole('heading', { name: 'Tasdiqlash_qarori.pdf' })).toBeInTheDocument()
  })

  it("Markaz kutayotgan xodimni tasdiqlaydi — u kutayotganlar ro'yxatidan chiqadi", async () => {
    const user = userEvent.setup()
    renderAt(paths.employees)
    await signIn('admin', 'Admin@2026')

    // Tasdiqlovchiga birinchi ochiladigan tab — kutayotganlar
    await user.click(await screen.findByRole('button', { name: 'Aziz Rahimov' }))
    const sheet = await screen.findByRole('dialog')
    expect(within(sheet).getByText('Buyruq_45-K.pdf')).toBeInTheDocument()

    // Sababsiz rad etib bo'lmaydi
    await user.click(within(sheet).getByRole('button', { name: 'employees.decision.reject' }))
    await user.click(within(sheet).getByRole('button', { name: 'employees.decision.confirmReject' }))
    expect(await within(sheet).findByText('errors.COMMENT_REQUIRED')).toBeInTheDocument()
    await user.click(within(sheet).getByRole('button', { name: 'common.cancel' }))

    await user.click(within(sheet).getByRole('button', { name: 'employees.decision.approve' }))
    expect(await within(sheet).findByText('employees.status.ACTIVE')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Aziz Rahimov' })).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Javlon Mirzayev' })).toBeInTheDocument()
  })

  it("tashkilot admini rad etilgan xodimning sababini ko'radi va tuzatish formasini ochadi", async () => {
    const user = userEvent.setup()
    renderAt(paths.employees)
    await signIn('ishtirokchi', 'Ishtirokchi@2026')

    // Boshqa tashkilot xodimi ko'rinmaydi
    expect(await screen.findByRole('button', { name: 'Nodira Qosimova' })).toBeInTheDocument()
    expect(screen.queryByText('Javlon Mirzayev')).not.toBeInTheDocument()
    // Admin uchun filtr tugmasi yo'q — qidiruv sahifada ochiq
    expect(screen.queryByRole('button', { name: 'filters.title' })).not.toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Nodira Qosimova' }))
    const sheet = await screen.findByRole('dialog')
    expect(within(sheet).getByText(/lavozimi ko'rsatilmagan/)).toBeInTheDocument()
    expect(within(sheet).queryByRole('button', { name: 'employees.decision.approve' })).not.toBeInTheDocument()

    await user.click(within(sheet).getByRole('button', { name: 'employees.detail.edit' }))
    const form = await screen.findByRole('dialog', { name: 'employees.form.editTitle' })
    expect(within(form).getByLabelText('employees.fields.username')).toHaveValue('nodira')
    expect(within(form).getByText('Buyruq_39-K.pdf')).toBeInTheDocument()
  })

  it('tasdiqlanmagan xodim tizimga kira olmaydi', async () => {
    renderAt(paths.signIn)
    await signIn('aziz', 'Aziz@2026')
    expect(await screen.findByText('errors.USER_PENDING')).toBeInTheDocument()
  })

  it("Markaz xodimlarni tashkilot bo'yicha filtrlaydi; filtr tugmasida faol filtrlar soni", async () => {
    const user = userEvent.setup()
    const router = renderAt(paths.employees)
    await signIn('admin', 'Admin@2026')

    expect(await screen.findByRole('button', { name: 'Aziz Rahimov' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'filters.title' }))
    // Yorliqni bosish maydonni faollashtirmaydi — faqat maydonning o'zi
    const filters = await screen.findByRole('dialog')
    await user.click(within(filters).getByText('employees.columns.organization'))
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false')
    expect(within(filters).getByRole('searchbox')).not.toHaveFocus()
    await user.click(screen.getByRole('combobox'))
    await user.type(await screen.findByPlaceholderText('filters.searchOrganization'), 'Hudud')
    await user.click(await screen.findByRole('option', { name: /Hududloyiha/ }))

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Aziz Rahimov' })).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Javlon Mirzayev' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'filters.titleActive' })).toBeInTheDocument()
    expect(router.state.location.search).toContain('org=org-hududloyiha')

    // Qidiruv ham filtr oynasida (tashkilot tanlangach oyna ochiq qoladi)
    await user.type(await screen.findByLabelText('employees.columns.employee'), 'nomavjud')
    expect(await screen.findByText('common.noData')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'filters.reset' }))
    expect(await screen.findByRole('button', { name: 'Aziz Rahimov' })).toBeInTheDocument()
    expect(router.state.location.search).not.toContain('org=')
  })

  it("tizim administratori tashkilotni bloklaydi: sababsiz bo'lmaydi, holat darhol o'zgaradi", async () => {
    const user = userEvent.setup()
    renderAt(paths.organizations)
    await signIn('admin', 'Admin@2026')

    await user.click(await screen.findByRole('button', { name: /Hududloyiha/ }))
    const sheet = await screen.findByRole('dialog')
    expect(within(sheet).getByText('Sardor Tursunov')).toBeInTheDocument()

    await user.click(within(sheet).getByRole('button', { name: 'organizations.block.open' }))
    const dialog = await screen.findByRole('dialog', { name: 'organizations.block.title' })
    await user.click(within(dialog).getByRole('button', { name: 'organizations.block.confirm' }))
    expect(await within(dialog).findByText('errors.COMMENT_REQUIRED')).toBeInTheDocument()
    await user.type(within(dialog).getByLabelText(/organizations.block.reason/), 'Litsenziya muddati tugagan')
    await user.click(within(dialog).getByRole('button', { name: 'organizations.block.confirm' }))

    expect(await within(sheet).findByText('Litsenziya muddati tugagan')).toBeInTheDocument()
    expect(within(sheet).getByRole('button', { name: 'organizations.unblock.open' })).toBeInTheDocument()
  })

  it("bloklangan tashkilot xodimi kira olmaydi; Markaz arizada bloklash sababini ko'radi", async () => {
    renderAt(paths.signIn)
    await signIn('qurilish', 'Qurilish@2026')
    expect(await screen.findByText('errors.USER_BLOCKED')).toBeInTheDocument()
  })

  it("Markaz bloklangan arizada sabab va qaytadigan holatni ko'radi, amal tugmalari yo'q", async () => {
    renderAt('/applications/app-0009')
    await signIn('markaz', 'Markaz@2026')
    expect(await screen.findByText('applications.blockedBanner')).toBeInTheDocument()
    expect(screen.getAllByText(/litsenziyasi muddati tugagan/).length).toBeGreaterThan(0)
    expect(screen.getByText('applications.blockedResume')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'review.open' })).not.toBeInTheDocument()
  })

  it("qo'ng'iroqchada o'qilmaganlar soni; xabar bosilsa arizaga o'tadi va o'qilgan bo'ladi", async () => {
    const user = userEvent.setup()
    const router = renderAt(paths.dashboard)
    await signIn('markaz', 'Markaz@2026')

    const bell = await screen.findByRole('button', { name: 'notifications.bellUnread' })
    await user.click(bell)
    const popup = await screen.findByRole('dialog')
    const returned = await within(popup).findByRole('button', {
      name: /notifications.types.APPLICATION_GIS_RETURNED.title/,
    })
    await user.click(returned)

    await waitFor(() => expect(router.state.location.pathname).toBe('/applications/app-0007'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it("bildirishnomalar sahifasi: o'qilmaganlar tabi, hammasini o'qilgan qilish", async () => {
    const user = userEvent.setup()
    renderAt(`${paths.notifications}?tab=unread`)
    await signIn('markaz', 'Markaz@2026')

    // Bildirishnomalar GET'i muddat ogohlantirishlarini butun arizalar ustida hisoblaydi — yuklangan muhitda sekinroq
    const items = await screen.findAllByRole('button', { name: /notifications.types/ }, { timeout: 5000 })
    expect(items.length).toBeGreaterThan(0)
    await user.click(screen.getAllByRole('button', { name: 'notifications.markAllRead' })[0])
    expect(await screen.findByText('notifications.emptyUnread')).toBeInTheDocument()
  })

  it("bosh sahifa: rahbar tashkilotlar kesimi va viloyat filtrini ko'radi, tashkilot — faqat o'z oqimini", async () => {
    renderAt(paths.dashboard)
    await signIn('rahbar', 'Rahbar@2026')
    expect(await screen.findByText('analytics.organizations.title', {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.getByText('analytics.stages.title')).toBeInTheDocument()
    expect(screen.getByText('analytics.allRegions')).toBeInTheDocument()

    // Jadval ko'rinishiga o'tish — xuddi shu raqamlar matn sifatida
    const user = userEvent.setup()
    // Almashtirgich ma'lumot kelgandan keyin chiqadi (yuklanayotganda jadval yo'q)
    const toggles = await screen.findAllByRole('button', { name: 'analytics.showTable' }, { timeout: 5000 })
    await user.click(toggles[0])
    expect(screen.getByRole('columnheader', { name: 'analytics.table.period' })).toBeInTheDocument()
  })

  it("bosh sahifa: tashkilot xodimi reyestr kesimlari va tashkilotlar jadvalini ko'rmaydi", async () => {
    renderAt(paths.dashboard)
    await signIn('xodim', 'Xodim@2026')
    expect(await screen.findByText('analytics.kpi.received', {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.getByText('analytics.returnReasons.title')).toBeInTheDocument()
    expect(screen.queryByText('analytics.organizations.title')).not.toBeInTheDocument()
    expect(screen.queryByText('analytics.regions.title')).not.toBeInTheDocument()
    expect(screen.queryByText('analytics.allRegions')).not.toBeInTheDocument()
  })

  it("hisobotlar: rahbar yig'ma hisobotni ko'radi va davr turini almashtiradi; tashkilotga bo'lim yo'q", async () => {
    renderAt(paths.reports)
    await signIn('rahbar', 'Rahbar@2026')
    expect(await screen.findByText('reports.doc.title', {}, { timeout: 5000 })).toBeInTheDocument()
    for (const id of ['kpis', 'regions', 'documentTypes', 'stages', 'returnReasons', 'organizations', 'violations'])
      expect(screen.getByRole('heading', { name: `reports.sections.${id}.title` })).toBeInTheDocument()
    // Jami qatori — hududlar, hujjat turlari, tashkilotlar
    expect(screen.getAllByRole('cell', { name: 'reports.total' })).toHaveLength(3)

    const user = userEvent.setup()
    await user.click(screen.getByRole('tab', { name: 'reports.types.quarter' }))
    // Chorak tanlandi — davr ro'yxatida choraklar (standart: oxirgi tugagan chorak)
    expect(await screen.findByRole('combobox', { name: 'reports.period' })).toHaveTextContent('reports.quarterLabel')
    expect(await screen.findByText('reports.doc.title', {}, { timeout: 5000 })).toBeInTheDocument()
  })

  it("hisobotlar: tashkilot menyuda bo'limni ko'rmaydi, manzil orqali kirsa — ruxsat yo'q", async () => {
    renderAt(paths.reports)
    await signIn('ishtirokchi', 'Ishtirokchi@2026')
    expect(await screen.findByText('errors.forbiddenTitle')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'nav.reports' })).not.toBeInTheDocument()
  })
})
