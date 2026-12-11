import { Navigate, Outlet, useLocation } from 'react-router'

import { tokenStorage } from '@/Api/auth/tokenStorage'
import { useAccess, useMe } from '@/Api/auth/useAuth'
import PageLoader from '@/Components/common/PageLoader'
import RouteError from '@/Components/organisms/error-boundary/RouteError'
import { paths } from '@/Routes/paths'

/** Token bo'lmasa login sahifasiga; /me va /me/access yuklanmaguncha sahifa chizilmaydi */
export default function AuthGuard() {
  // Token cookie'da (React tashqarisida) — kompilyator uni bir marta hisoblab, eskirgan qiymatni saqlab qolmasin
  'use no memo'
  const location = useLocation()
  const me = useMe()
  const access = useAccess()

  if (!tokenStorage.getAccess()) {
    const from = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`${paths.signIn}?from=${from}`} replace />
  }
  if (me.isError || access.isError) return <RouteError />
  if (!me.data || !access.data) return <PageLoader fullScreen />
  return <Outlet />
}
