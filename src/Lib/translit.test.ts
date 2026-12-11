import { cyrToLat } from './translit'

describe('cyrToLat', () => {
  it.each([
    ['Мавжуд', 'Mavjud'],
    ['Лойиҳавий', 'Loyihaviy'],
    ['Қишлоқ хўжалиги экин ерлари', "Qishloq xo'jaligi ekin yerlari"],
    ['Ўрта босимли', "O'rta bosimli"],
    ['Ёнғин гидранти', "Yong'in gidranti"],
    ['Реконструкция', 'Rekonstruksiya'],
    ['Шаҳар маркази', 'Shahar markazi'],
    ['Маданий мерос бинолари', 'Madaniy meros binolari'],
    ['Табиий газ', 'Tabiiy gaz'],
    ['Тошкент', 'Toshkent'],
    ['ШАҲАР', 'SHAHAR'],
    ['Санитария-муҳофаза зонаси (СМЗ)', 'Sanitariya-muhofaza zonasi (SMZ)'],
    ['Ер ости сувлари', 'Yer osti suvlari'],
    ['Ҳ1 — Шаклланган ҳудудлар', 'H1 — Shakllangan hududlar'],
  ])('%s → %s', (cyr, lat) => {
    expect(cyrToLat(cyr)).toBe(lat)
  })

  it('lotin matnini o‘zgartirmaydi', () => {
    expect(cyrToLat('FF1 – Mavjud, 1726280')).toBe('FF1 – Mavjud, 1726280')
  })
})
