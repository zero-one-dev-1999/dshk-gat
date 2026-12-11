/**
 * O'zbek kirill → lotin transliteratsiyasi.
 *
 * Normativ hujjatlar (Nizom, Talablar) kirillda. Ma'lumotnomalar manbadagidek kirillda saqlanadi,
 * lotin ko'rinishi shu funksiya bilan olinadi — qo'lda ko'chirishdagi xatolarning oldi olinadi.
 * Loyiha konvensiyasi: o'zbekchada oddiy apostrof (') ishlatiladi.
 */
const MAP: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'x',
  ч: 'ch',
  ш: 'sh',
  ъ: "'",
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  ў: "o'",
  қ: 'q',
  ғ: "g'",
  ҳ: 'h',
  ё: 'yo',
  ы: 'i',
  щ: 'sh',
}

const VOWELS = 'аеёиоуэюяўы'

function isUpper(ch: string) {
  return ch !== ch.toLowerCase()
}

export function cyrToLat(text: string): string {
  let out = ''
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const lower = ch.toLowerCase()
    const prev = text[i - 1]?.toLowerCase() ?? ''
    const next = text[i + 1] ?? ''

    let lat: string
    if (lower === 'е') {
      // so'z boshida va unlidan keyin "ye", aks holda "e"
      lat = !prev || !/[а-яёўқғҳ]/.test(prev) || VOWELS.includes(prev) || prev === 'ъ' ? 'ye' : 'e'
    } else if (lower === 'ц') {
      // so'z boshida va undoshdan keyin "s", unlidan keyin "ts"
      lat = prev && VOWELS.includes(prev) ? 'ts' : 's'
    } else if (lower in MAP) {
      lat = MAP[lower]
    } else {
      out += ch
      continue
    }

    if (isUpper(ch) && lat.length > 0) {
      // "Ш" → "Sh", lekin butun so'z katta harfda bo'lsa "ШАҲАР" → "SHAHAR"
      const nextUpper = next && isUpper(next) && next.toLowerCase() !== next.toUpperCase()
      lat = nextUpper ? lat.toUpperCase() : lat[0].toUpperCase() + lat.slice(1)
    }
    out += lat
  }
  return out
}
