/**
 * Tarjimalar public/locales/{lng}/translation.json dan HTTP orqali yuklanadi (bundle'ga kirmaydi).
 * Kodlar kichik harfda (`uz-cyrl`) — backend'ga yuborishda apiLanguage() BCP 47 ga o'giradi.
 */
import i18n from 'i18next'
import HttpBackend from 'i18next-http-backend'
import { initReactI18next } from 'react-i18next'

import { LANGUAGES, type Language } from './languages'

export { LANGUAGES, type Language }

export const LANGUAGE_STORAGE_KEY = 'i18n_language'
const FALLBACK: Language = 'uz'

function initialLanguage(): Language {
  const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY)
  return LANGUAGES.some((l) => l.code === saved) ? (saved as Language) : FALLBACK
}

i18n.on('languageChanged', (lng) => {
  localStorage.setItem(LANGUAGE_STORAGE_KEY, lng)
  document.documentElement.lang = lng === 'uz-cyrl' ? 'uz-Cyrl' : lng
})

export const i18nReady = i18n
  .use(HttpBackend)
  .use(initReactI18next)
  .init({
    lng: initialLanguage(),
    fallbackLng: FALLBACK,
    supportedLngs: LANGUAGES.map((l) => l.code),
    lowerCaseLng: true,
    load: 'currentOnly',
    backend: { loadPath: '/locales/{{lng}}/translation.json' },
    interpolation: { escapeValue: false },
    react: { useSuspense: true },
  })

export default i18n
