import { analyticsHandlers } from './analytics'
import { applicationHandlers } from './applications'
import { authHandlers } from './auth'
import { employeeHandlers } from './employees'
import { notificationHandlers } from './notifications'
import { organizationHandlers } from './organizations'
import { referenceHandlers } from './references'
import { reportHandlers } from './reports'

export const handlers = [
  ...authHandlers,
  ...referenceHandlers,
  ...applicationHandlers,
  ...employeeHandlers,
  ...organizationHandlers,
  ...notificationHandlers,
  ...analyticsHandlers,
  ...reportHandlers,
]
