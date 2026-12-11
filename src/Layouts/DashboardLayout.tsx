import { Outlet } from 'react-router'

import AppHeader from '@/Components/organisms/header/AppHeader'
import AppSidebar from '@/Components/organisms/sidebar/AppSidebar'

export default function DashboardLayout() {
  return (
    <div className="flex h-svh overflow-hidden">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <main className="flex-1 overflow-y-auto bg-muted/40">
          <div className="mx-auto w-full max-w-7xl p-4 md:p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
