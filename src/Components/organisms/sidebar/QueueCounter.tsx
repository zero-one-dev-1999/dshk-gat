import { centerQueuesFor } from '@/Api/applications/reviewRules'
import { useApplicationStats } from '@/Api/applications/useApplications'
import { useAccess } from '@/Api/auth/useAuth'

/** Markaz navbatidagi arizalar soni. Menyu yig'ilganda — faqat nuqta (son sig'maydi) */
export default function QueueCounter({ collapsed }: { collapsed: boolean }) {
  const { data: access } = useAccess()
  const queues = centerQueuesFor(access)
  const { data: stats } = useApplicationStats(queues.length > 0)
  const count = stats ? queues.reduce((sum, s) => sum + stats.byStatus[s], 0) : 0
  if (!count) return null

  if (collapsed) return <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-sidebar-primary" />
  return (
    // Fon to'q — son sidebar fonining rangida, och ko'k doira ichida
    <span className="ml-auto min-w-5 rounded-full bg-sidebar-primary px-1.5 text-center text-xs leading-5 font-semibold text-sidebar">
      {count}
    </span>
  )
}
