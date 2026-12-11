import { canAny } from '@/Api/auth/accessRules'
import { useAccess } from '@/Api/auth/useAuth'
import { useEmployeeStats } from '@/Api/employees/useEmployees'

import CounterBadge from './CounterBadge'

/** Markaz tasdig'ini kutayotgan xodimlar soni — faqat tasdiqlovchiga (admin uchun bu ish emas, kutish) */
export default function EmployeeCounter({ collapsed }: { collapsed: boolean }) {
  const { data: access } = useAccess()
  const approver = canAny(access, ['EMPLOYEE_APPROVE'])
  const { data: stats } = useEmployeeStats({}, approver)
  return <CounterBadge count={approver ? (stats?.byStatus.PENDING ?? 0) : 0} collapsed={collapsed} />
}
