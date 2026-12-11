/** Yon ta'sirsiz: i18next'ni ishga tushirmasdan import qilish mumkin (komponentlar va testlar uchun) */
export const LANGUAGES = [
  { code: 'uz', label: "O'zbekcha" },
  { code: 'uz-cyrl', label: 'Ўзбекча' },
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
] as const
export type Language = (typeof LANGUAGES)[number]['code']
