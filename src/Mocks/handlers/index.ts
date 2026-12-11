import { applicationHandlers } from './applications'
import { authHandlers } from './auth'
import { referenceHandlers } from './references'

export const handlers = [...authHandlers, ...referenceHandlers, ...applicationHandlers]
