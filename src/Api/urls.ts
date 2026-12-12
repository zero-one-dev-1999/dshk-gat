/** Barcha endpoint yo'llari. baseURL (`/api`) axiosInstance'da qo'shiladi. */

// Autentifikatsiya
export const AUTH_LOGIN_URL = '/auth/login'
export const AUTH_REFRESH_URL = '/auth/refresh'
export const AUTH_LOGOUT_URL = '/auth/logout'

// Joriy foydalanuvchi
export const ME_URL = '/me'
export const ME_ACCESS_URL = '/me/access'

// Ma'lumotnomalar
export const REF_DOCUMENT_TYPES_URL = '/references/document-types'
export const REF_SOATO_URL = '/references/soato'
export const REF_LAYERS_URL = '/references/layers'

/** 401 bo'lsa token yangilanmaydigan endpointlar */
export const AUTH_URLS = [AUTH_LOGIN_URL, AUTH_REFRESH_URL, AUTH_LOGOUT_URL]

// Arizalar
export const APPLICATIONS_URL = '/applications'
export const APPLICATIONS_STATS_URL = '/applications/stats'
export const applicationUrl = (id: string) => `${APPLICATIONS_URL}/${id}`
export const applicationActionsUrl = (id: string) => `${applicationUrl(id)}/actions`
export const applicationFilesUrl = (id: string) => `${applicationUrl(id)}/files`
export const applicationFileUrl = (id: string, fileId: string) => `${applicationFilesUrl(id)}/${fileId}`

// Xodimlar (tashkilot admini qo'shadi, Markaz tasdiqlaydi)
export const EMPLOYEES_URL = '/employees'
export const EMPLOYEES_STATS_URL = '/employees/stats'
export const employeeUrl = (id: string) => `${EMPLOYEES_URL}/${id}`
export const employeeDocumentUrl = (id: string) => `${employeeUrl(id)}/document`
export const employeeDecisionUrl = (id: string) => `${employeeUrl(id)}/decision`

// Tashkilotlar
export const ORGANIZATIONS_URL = '/organizations'
export const organizationUrl = (id: string) => `${ORGANIZATIONS_URL}/${id}`
export const organizationBlockUrl = (id: string) => `${organizationUrl(id)}/block`
export const organizationUnblockUrl = (id: string) => `${organizationUrl(id)}/unblock`
export const organizationAdminUrl = (id: string) => `${organizationUrl(id)}/admin`

// Bildirishnomalar
export const NOTIFICATIONS_URL = '/notifications'
export const NOTIFICATIONS_READ_ALL_URL = '/notifications/read-all'
export const notificationReadUrl = (id: string) => `${NOTIFICATIONS_URL}/${id}/read`

// Tahliliy ko'rsatkichlar (bosh sahifa, hisobotlar)
export const ANALYTICS_SUMMARY_URL = '/analytics/summary'
export const REPORT_CONSOLIDATED_URL = '/reports/consolidated'
