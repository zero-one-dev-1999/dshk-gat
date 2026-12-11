import { Bell, Menu } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import LanguageSwitcher from '@/Components/common/LanguageSwitcher'
import Brand from '@/Components/organisms/sidebar/Brand'
import SidebarNav from '@/Components/organisms/sidebar/SidebarNav'
import { Button } from '@/Components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/Components/ui/sheet'
import { paths } from '@/Routes/paths'

import UserMenu from './UserMenu'

export default function AppHeader() {
  const { t } = useTranslation()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b bg-background px-4">
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="md:hidden" aria-label={t('nav.expand')}>
            <Menu />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 border-none bg-sidebar p-0 text-sidebar-foreground">
          <SheetTitle className="sr-only">{t('app.name')}</SheetTitle>
          <div className="flex h-16 items-center px-4">
            <Brand />
          </div>
          <div className="px-3 py-4">
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      <div className="ml-auto flex items-center gap-1">
        <LanguageSwitcher />
        <Button asChild variant="ghost" size="icon" aria-label={t('header.notifications')}>
          <Link to={paths.notifications}>
            <Bell />
          </Link>
        </Button>
        <UserMenu />
      </div>
    </header>
  )
}
