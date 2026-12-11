import i18n from 'i18next'

/** i18next kodlari kichik harfda (`uz-cyrl`); backend'ga BCP 47 ko'rinishida yuboriladi. */
export function apiLanguage(lng: string = i18n.language || 'uz'): string {
  return lng.toLowerCase() === 'uz-cyrl' ? 'uz-Cyrl' : lng.toLowerCase()
}
