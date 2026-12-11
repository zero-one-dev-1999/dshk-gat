import type { ReactNode } from 'react'

import { canAny } from '@/Api/auth/accessRules'
import type { Permission } from '@/Api/auth/types'
import { useAccess } from '@/Api/auth/useAuth'
import Forbidden from '@/Components/common/Forbidden'

export default function PermissionGuard({ anyOf, children }: { anyOf?: Permission[]; children: ReactNode }) {
  const { data } = useAccess()
  if (anyOf && !canAny(data, anyOf)) return <Forbidden />
  return children
}
