import { centerQueuesFor } from '@/Api/applications/reviewRules'
import { useApplicationStats } from '@/Api/applications/useApplications'
import { useAccess } from '@/Api/auth/useAuth'

import CounterBadge from './CounterBadge'

/** Markaz navbatidagi arizalar soni */
export default function QueueCounter({ collapsed }: { collapsed: boolean }) {
  const { data: access } = useAccess()
  const queues = centerQueuesFor(access)
  const { data: stats } = useApplicationStats(queues.length > 0)
  const count = stats ? queues.reduce((sum, s) => sum + stats.byStatus[s], 0) : 0
  return <CounterBadge count={count} collapsed={collapsed} />
}
