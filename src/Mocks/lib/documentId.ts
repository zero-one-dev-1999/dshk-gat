/**
 * Shaharsozlik hujjati identifikatori — 3-ilova (identifikatsiya tartibi).
 *
 * Format: TT–SOATO–YYYY–NNNN, masalan "БР–1726280–2026–0001".
 *  - ID faqat tizim tomonidan beriladi, qo'lda kiritilmaydi va o'zgartirilmaydi;
 *  - NNNN — bir xil TT+SOATO+YIL uchun tartib raqami;
 *  - hujjat bir nechta hududni qamrasa, yuqoriroq darajadagi SOATO olinadi.
 *
 * Haqiqiy tizimda bu backend'da. Ochiq savol: kod kirillda (БР) yoki lotinda (BR) bo'ladimi.
 */
const SEP = '–' // 3-ilovadagi kabi en dash
const COUNTRY_SOATO = '17'

export function formatDocumentId(typeCode: string, soato: string, year: number, seq: number): string {
  return [typeCode, soato, String(year), String(seq).padStart(4, '0')].join(SEP)
}

export function parseDocumentId(id: string): { typeCode: string; soato: string; year: number; seq: number } | null {
  const parts = id.split(SEP)
  if (parts.length !== 4) return null
  const [typeCode, soato, year, seq] = parts
  if (!/^\d+$/.test(soato) || !/^\d{4}$/.test(year) || !/^\d{4}$/.test(seq)) return null
  return { typeCode, soato, year: Number(year), seq: Number(seq) }
}

/** Keyingi bo'sh ID: shu prefiksdagi eng katta raqam + 1 (o'chirilganlar qayta ishlatilmaydi) */
export function nextDocumentId(existingIds: string[], typeCode: string, soato: string, year: number): string {
  const max = existingIds
    .map(parseDocumentId)
    .filter((p) => p && p.typeCode === typeCode && p.soato === soato && p.year === year)
    .reduce((m, p) => Math.max(m, p!.seq), 0)
  return formatDocumentId(typeCode, soato, year, max + 1)
}

/**
 * Bir nechta hudud uchun umumiy SOATO: hammasi bitta viloyatda bo'lsa viloyat kodi (4 xona),
 * aks holda respublika kodi.
 */
export function commonSoato(codes: string[]): string {
  const unique = [...new Set(codes)]
  if (unique.length === 0) throw new Error('SOATO_REQUIRED')
  if (unique.length === 1) return unique[0]
  const regions = new Set(unique.map((c) => c.slice(0, 4)))
  return regions.size === 1 ? [...regions][0] : COUNTRY_SOATO
}
