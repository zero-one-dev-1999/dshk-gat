import type { ApplicationAction, ApplicationStatus } from '@/Api/applications/types'

/** `actions.*` tarjima kaliti. GIS qaytargan arizani qabul qilish — "qayta yuborish": ID allaqachon berilgan */
export type ActionLabelKey = ApplicationAction | 'RESEND'

export const actionLabelKey = (status: ApplicationStatus, action: ApplicationAction): ActionLabelKey =>
  action === 'ACCEPT' && status === 'GIS_RETURNED' ? 'RESEND' : action

export const isReturnAction = (action: ApplicationAction) => action === 'RETURN' || action === 'GIS_RETURN'
