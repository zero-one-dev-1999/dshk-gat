import { SIDEBAR_ITEMS } from '@/Components/organisms/sidebar/sidebarItems'

import { MAIN_ROUTES } from './mainRoutes'
import { paths } from './paths'

describe('marshrutlar', () => {
  it('sidebar havolalarining har biri mavjud marshrutga olib boradi', () => {
    const routePaths = MAIN_ROUTES.map((r) => r.path)
    for (const item of SIDEBAR_ITEMS) expect(routePaths, item.key).toContain(item.path)
  })

  // Aks holda menyuda ko'rinib, bosilganda "Ruxsat yo'q" chiqadigan (yoki aksincha) band paydo bo'ladi
  it('sidebar va marshrut ruxsatlari bir xil', () => {
    for (const item of SIDEBAR_ITEMS) {
      const route = MAIN_ROUTES.find((r) => r.path === item.path)
      expect(route?.anyOf, item.key).toEqual(item.anyOf)
    }
  })

  it('marshrutlar takrorlanmaydi va hammasi paths dan olingan', () => {
    const routePaths = MAIN_ROUTES.map((r) => r.path)
    expect(new Set(routePaths).size).toBe(routePaths.length)
    const known = Object.values(paths) as string[]
    for (const p of routePaths) expect(known).toContain(p)
  })
})
