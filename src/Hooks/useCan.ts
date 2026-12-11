import { can } from '@/Api/auth/accessRules'
import type { Permission } from '@/Api/auth/types'
import { useAccess } from '@/Api/auth/useAuth'

export function useCan(permission: Permission | Permission[]): boolean {
  const { data } = useAccess()
  return can(data, permission)
}
