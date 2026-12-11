import { Navigate, Outlet, useSearchParams } from 'react-router'

import { tokenStorage } from '@/Api/auth/tokenStorage'
import { safeRedirect } from '@/Lib/safeRedirect'

export default function GuestGuard() {
  // Token cookie'da (React tashqarisida) — kompilyator uni bir marta hisoblab, eskirgan qiymatni saqlab qolmasin
  'use no memo'
  const [params] = useSearchParams()
  if (tokenStorage.getAccess()) return <Navigate to={safeRedirect(params.get('from'))} replace />
  return <Outlet />
}
