import { Outlet } from 'react-router'

import AppHeader from '@/Components/organisms/header/AppHeader'
import AppSidebar from '@/Components/organisms/sidebar/AppSidebar'

export default function DashboardLayout() {
  return (
    <div className="flex h-svh overflow-hidden print:block print:h-auto print:overflow-visible">
      {/* Chop etishda faqat sahifa mazmuni qoladi (hisobotni PDF qilish) */}
      <div className="contents print:hidden">
        <AppSidebar />
      </div>
      <div className="flex min-w-0 flex-1 flex-col print:block">
        <div className="contents print:hidden">
          <AppHeader />
        </div>
        {/*
          relative — absolute elementlar (masalan, ekran o'quvchi uchun sr-only matn) skroll konteyneri ichida
          joylashsin. Aks holda ular hujjatga "qochib", sahifada ikkinchi skroll paydo bo'ladi.
        */}
        <main className="relative flex-1 overflow-y-auto bg-muted/40 print:overflow-visible print:bg-transparent">
          <div className="mx-auto w-full max-w-7xl p-4 md:p-6 print:max-w-none print:p-0">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
