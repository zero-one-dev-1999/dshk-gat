import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'

import { canAny } from '@/Api/auth/accessRules'
import { useAccess } from '@/Api/auth/useAuth'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/Components/ui/tooltip'
import { cn } from '@/Lib/utils'
import { paths } from '@/Routes/paths'

import EmployeeCounter from './EmployeeCounter'
import QueueCounter from './QueueCounter'
import { SIDEBAR_ITEMS, type SidebarItem } from './sidebarItems'

interface SidebarNavProps {
  collapsed?: boolean
  onNavigate?: () => void
}

export default function SidebarNav({ collapsed = false, onNavigate }: SidebarNavProps) {
  const { t } = useTranslation()
  const { data: access } = useAccess()
  const visible = SIDEBAR_ITEMS.filter((i) => !i.anyOf || canAny(access, i.anyOf))

  const renderItem = (item: SidebarItem) => {
    const link = (
      <NavLink
        to={item.path}
        // "/" har qanday manzilning boshlanishi — faqat aniq mos kelganda faol
        end={item.path === paths.dashboard}
        onClick={onNavigate}
        className={({ isActive }) =>
          cn(
            'relative flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors',
            'text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground',
            isActive && 'bg-sidebar-accent text-sidebar-foreground [&>svg]:text-sidebar-primary',
            collapsed && 'justify-center px-0',
          )
        }
      >
        <item.icon className="size-4.5 shrink-0" />
        {!collapsed && <span className="truncate">{t(`nav.${item.key}`)}</span>}
        {item.counter === 'centerQueue' && <QueueCounter collapsed={collapsed} />}
        {item.counter === 'employeeApprovals' && <EmployeeCounter collapsed={collapsed} />}
      </NavLink>
    )
    return (
      <li key={item.key}>
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>{link}</TooltipTrigger>
            <TooltipContent side="right">{t(`nav.${item.key}`)}</TooltipContent>
          </Tooltip>
        ) : (
          link
        )}
      </li>
    )
  }

  return (
    <nav className="flex flex-col gap-6">
      {(['main', 'admin'] as const).map((section) => {
        const items = visible.filter((i) => i.section === section)
        if (!items.length) return null
        return (
          <div key={section} className="space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1 text-xs font-medium tracking-wide text-sidebar-muted/70 uppercase">
                {t(`nav.${section}`)}
              </p>
            )}
            <ul className="space-y-1">{items.map(renderItem)}</ul>
          </div>
        )
      })}
    </nav>
  )
}
