import { LogOut } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { useAccess, useLogout, useMe } from '@/Api/auth/useAuth'
import { Avatar, AvatarFallback } from '@/Components/ui/avatar'
import { Badge } from '@/Components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/Components/ui/dropdown-menu'
import { paths } from '@/Routes/paths'

const initials = (fullName: string) =>
  fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()

export default function UserMenu() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data: me } = useMe()
  const { data: access } = useAccess()
  const logout = useLogout()

  if (!me || !access) return null

  const onLogout = () => logout.mutate(undefined, { onSettled: () => navigate(paths.signIn, { replace: true }) })

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('header.userMenu')}
        className="flex items-center gap-3 rounded-md px-2 py-1.5 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Avatar className="size-8">
          <AvatarFallback className="bg-primary text-xs text-primary-foreground">
            {initials(me.fullName)}
          </AvatarFallback>
        </Avatar>
        <div className="hidden leading-tight lg:block">
          <p className="text-sm font-medium">{me.fullName}</p>
          <p className="text-xs text-muted-foreground">{t(`roles.${access.roles[0]}`)}</p>
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="space-y-1 font-normal">
          <p className="font-medium">{me.fullName}</p>
          <p className="text-xs text-muted-foreground">{me.position}</p>
          <p className="text-xs text-muted-foreground">{me.organization.name}</p>
          <div className="flex flex-wrap gap-1 pt-1">
            {access.roles.map((r) => (
              <Badge key={r} variant="secondary">
                {t(`roles.${r}`)}
              </Badge>
            ))}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onLogout} disabled={logout.isPending}>
          <LogOut />
          {t('auth.logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
