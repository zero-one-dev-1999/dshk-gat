import type { ApplicationStatus } from '@/Api/applications/types'

/** Holat ranglari mavzudagi --status-* tokenlaridan (index.css) */
export const STATUS_CLASS: Record<ApplicationStatus, string> = {
  DRAFT: 'bg-status-draft/12 text-status-draft border-status-draft/30',
  SUBMITTED: 'bg-status-center/12 text-status-center border-status-center/30',
  RETURNED: 'bg-status-returned/12 text-status-returned border-status-returned/30',
  IN_GIS: 'bg-status-gis/12 text-status-gis border-status-gis/30',
  GIS_RETURNED: 'bg-status-returned/12 text-status-returned border-status-returned/30',
  APPROVED: 'bg-status-ready/12 text-status-ready border-status-ready/30',
  PUBLISHED: 'bg-status-published/12 text-status-published border-status-published/30',
  BLOCKED: 'bg-destructive/10 text-destructive border-destructive/30',
}

export const STATUS_DOT: Record<ApplicationStatus, string> = {
  DRAFT: 'bg-status-draft',
  SUBMITTED: 'bg-status-center',
  RETURNED: 'bg-status-returned',
  IN_GIS: 'bg-status-gis',
  GIS_RETURNED: 'bg-status-returned',
  APPROVED: 'bg-status-ready',
  PUBLISHED: 'bg-status-published',
  BLOCKED: 'bg-destructive',
}
