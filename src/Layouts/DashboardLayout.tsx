import { Outlet } from 'react-router'

import AppHeader from '@/Components/organisms/header/AppHeader'
import AppSidebar from '@/Components/organisms/sidebar/AppSidebar'

export default function DashboardLayout() {
  return (
    <div className="flex h-svh overflow-hidden">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        {/*
          relative — absolute elementlar (masalan, ekran o'quvchi uchun sr-only matn) skroll konteyneri ichida
          joylashsin. Aks holda ular hujjatga "qochib", sahifada ikkinchi skroll paydo bo'ladi.
        */}
        <main className="relative flex-1 overflow-y-auto bg-muted/40">
          <div className="mx-auto w-full max-w-7xl p-4 md:p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
