import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/Lib/utils'
import { useAppStore } from '@/Store/useAppStore'

import Brand from './Brand'
import SidebarNav from './SidebarNav'

/** Desktop sidebar; mobilda xuddi shu SidebarNav header'dagi Sheet ichida ochiladi */
export default function AppSidebar() {
  const { t } = useTranslation()
  const collapsed = useAppStore((s) => s.sidebarCollapsed)
  const toggle = useAppStore((s) => s.toggleSidebar)

  return (
    <aside
      className={cn(
        'hidden shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:flex',
        collapsed ? 'w-16' : 'w-64',
      )}
    >
      <div className={cn('flex h-16 items-center', collapsed ? 'justify-center' : 'px-4')}>
        <Brand compact={collapsed} link />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <SidebarNav collapsed={collapsed} />
      </div>
      <div className="border-t border-sidebar-accent p-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? t('nav.expand') : t('nav.collapse')}
          className={cn(
            'flex h-9 w-full items-center gap-3 rounded-md px-3 text-sm text-sidebar-muted transition-colors',
            'hover:bg-sidebar-accent hover:text-sidebar-foreground',
            collapsed && 'justify-center px-0',
          )}
        >
          {collapsed ? <PanelLeftOpen className="size-4.5" /> : <PanelLeftClose className="size-4.5" />}
          {!collapsed && t('nav.collapse')}
        </button>
      </div>
    </aside>
  )
}
