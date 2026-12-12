/** Backend yo'q — demo (Vercel) ham mock bilan ishlashi uchun standart holat yoqilgan */
export const MOCKS_ENABLED = import.meta.env.VITE_USE_MOCKS !== 'false'

/**
 * OneID orqali kirish (Nizom 21-band). Hozircha tugma faqat OneID'ga o'tkazadi: kodni token'ga almashtirish
 * va qaytish manzili — backend ishi, ular tayyor bo'lgach bu yerga backend bergan manzil yoziladi.
 */
export const ONEID_URL = import.meta.env.VITE_ONEID_URL || 'https://id.egov.uz'
