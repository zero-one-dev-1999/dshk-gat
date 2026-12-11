/** Login'dan keyin faqat ilova ichidagi yo'lga qaytariladi — `?from=https://yomon.uz` (open redirect) ishlamaydi */
export function safeRedirect(from: string | null, fallback = '/'): string {
  return from && from.startsWith('/') && !from.startsWith('//') && !from.startsWith('/\\') ? from : fallback
}
