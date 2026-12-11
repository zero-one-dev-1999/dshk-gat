import { ClipboardList, FileStack, ListChecks, MapPinned, type LucideIcon } from 'lucide-react'

import type { Application } from '@/Api/applications/types'
import { FILE_KINDS } from '@/Api/applications/types'

export interface WizardStep {
  /** `wizard.steps.*` tarjima kaliti */
  key: 'details' | 'files' | 'boundary' | 'review'
  icon: LucideIcon
  /** Qadam to'ldirilganmi — stepper'da belgi uchun */
  done: (app: Application) => boolean
}

export const WIZARD_STEPS: WizardStep[] = [
  {
    key: 'details',
    icon: ClipboardList,
    done: (a) => !!(a.documentName && a.documentTypeCode && a.soatoCode && a.approvedAt && a.decisionNumber),
  },
  { key: 'files', icon: FileStack, done: (a) => FILE_KINDS.every((k) => a.files.some((f) => f.kind === k)) },
  { key: 'boundary', icon: MapPinned, done: (a) => !!a.boundary },
  { key: 'review', icon: ListChecks, done: () => false },
]

export const clampStep = (raw: string | null) => Math.min(WIZARD_STEPS.length, Math.max(1, Number(raw) || 1))
