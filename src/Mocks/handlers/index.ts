import { applicationHandlers } from './applications'
import { authHandlers } from './auth'
import { employeeHandlers } from './employees'
import { organizationHandlers } from './organizations'
import { referenceHandlers } from './references'

export const handlers = [
  ...authHandlers,
  ...referenceHandlers,
  ...applicationHandlers,
  ...employeeHandlers,
  ...organizationHandlers,
]
