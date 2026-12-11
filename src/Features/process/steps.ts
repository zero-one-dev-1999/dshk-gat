import { ClipboardCheck, DatabaseZap, FileUp, Layers3, type LucideIcon } from 'lucide-react'

import type { Role } from '@/Api/auth/types'

export interface ProcessStep {
  /** `dashboard.steps.*` tarjima kaliti */
  key: 'submit' | 'review' | 'gis' | 'publish'
  icon: LucideIcon
  roles: Role[]
  /** Nizom bo'yicha muddat, ish kunida (tashkilot uchun — hujjat tasdiqlangandan keyin) */
  deadlineDays: number
}

export const PROCESS_STEPS: ProcessStep[] = [
  { key: 'submit', icon: FileUp, roles: ['ORG_ADMIN', 'ORG_EMPLOYEE'], deadlineDays: 10 },
  { key: 'review', icon: ClipboardCheck, roles: ['CENTER_SPECIALIST'], deadlineDays: 3 },
  { key: 'gis', icon: Layers3, roles: ['GIS_SPECIALIST'], deadlineDays: 5 },
  { key: 'publish', icon: DatabaseZap, roles: ['CENTER_SPECIALIST'], deadlineDays: 1 },
]
