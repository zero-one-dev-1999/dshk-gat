/**
 * Har bir til fayli uz bilan bir xil kalitlarga ega bo'lishi kerak — tarjima tushib qolmasin.
 * Ko'plik qo'shimchalari (_one, _few, _many, _other) tilga qarab farq qiladi — taqqoslashda olib tashlanadi.
 */
const PLURAL = /_(zero|one|two|few|many|other)$/
const files = import.meta.glob<Record<string, unknown>>('/public/locales/*/translation.json', {
  eager: true,
  import: 'default',
})

function keys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object'
      ? keys(v as Record<string, unknown>, `${prefix}${k}.`)
      : [`${prefix}${k}`.replace(PLURAL, '')],
  )
}

describe('locales', () => {
  const byLang = Object.fromEntries(Object.entries(files).map(([path, json]) => [path.split('/').at(-2)!, json]))

  it('4 ta til bor', () => {
    expect(Object.keys(byLang).sort()).toEqual(['en', 'ru', 'uz', 'uz-cyrl'])
  })

  it.each(['uz-cyrl', 'ru', 'en'])('%s kalitlari uz bilan bir xil', (lng) => {
    const uniq = (xs: string[]) => [...new Set(xs)].sort()
    expect(uniq(keys(byLang[lng]))).toEqual(uniq(keys(byLang.uz)))
  })
})
