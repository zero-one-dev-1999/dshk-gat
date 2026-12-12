/** Barcha sahifa manzillari — havolalar faqat shu yerdan olinadi */
export const paths = {
  signIn: '/sign-in',
  dashboard: '/',
  applications: '/applications',
  applicationNew: '/applications/new',
  applicationDetail: '/applications/:id',
  applicationEdit: '/applications/:id/edit',
  review: '/review',
  reviewDetail: '/review/:id',
  employees: '/employees',
  organizations: '/organizations',
  references: '/references',
  notifications: '/notifications',
  reports: '/reports',
} as const

export const applicationPath = (id: string) => paths.applicationDetail.replace(':id', id)
export const reviewPath = (id: string) => paths.reviewDetail.replace(':id', id)

/** Usta qadamlari 1–4; qadam URL'da — sahifa yangilansa ham o'sha joyda qoladi */
export const applicationEditPath = (id: string, step?: number) =>
  paths.applicationEdit.replace(':id', id) + (step ? `?step=${step}` : '')
