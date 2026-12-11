/**
 * SOATO — NAMUNAVIY qism.
 *
 * Viloyat kodlari 4 xonali (1703…1735). Tuman kodlari faqat demo uchun:
 * 1726280 (Olmazor) 2-ilovadagi misoldan, qolganlari taxminiy. Haqiqiy SOATO klassifikatori
 * backend (davlat klassifikatori integratsiyasi) orqali keladi — frontend kodlarni o'zi to'qimaydi.
 */
import type { SoatoUnit } from '@/Api/references/types'

const region = (code: string, name: string): SoatoUnit => ({ code, name, level: 'REGION', parentCode: null })
const district = (code: string, name: string, level: SoatoUnit['level'] = 'DISTRICT'): SoatoUnit => ({
  code,
  name,
  level,
  parentCode: code.slice(0, 4),
})

export const SOATO_UNITS: SoatoUnit[] = [
  region('1735', 'Қорақалпоғистон Республикаси'),
  region('1703', 'Андижон вилояти'),
  region('1706', 'Бухоро вилояти'),
  region('1708', 'Жиззах вилояти'),
  region('1710', 'Қашқадарё вилояти'),
  region('1712', 'Навоий вилояти'),
  region('1714', 'Наманган вилояти'),
  region('1718', 'Самарқанд вилояти'),
  region('1722', 'Сурхондарё вилояти'),
  region('1724', 'Сирдарё вилояти'),
  region('1726', 'Тошкент шаҳри'),
  region('1727', 'Тошкент вилояти'),
  region('1730', 'Фарғона вилояти'),
  region('1733', 'Хоразм вилояти'),

  district('1726262', 'Учтепа тумани'),
  district('1726264', 'Бектемир тумани'),
  district('1726266', 'Юнусобод тумани'),
  district('1726269', 'Мирзо Улуғбек тумани'),
  district('1726273', 'Миробод тумани'),
  district('1726277', 'Яшнобод тумани'),
  district('1726280', 'Олмазор тумани'),
  district('1726283', 'Сергели тумани'),
  district('1726287', 'Яккасарой тумани'),
  district('1726290', 'Чилонзор тумани'),
  district('1726294', 'Шайхонтоҳур тумани'),

  district('1718401', 'Самарқанд шаҳри', 'CITY'),
  district('1718236', 'Ургут тумани'),
  district('1718212', 'Иштихон тумани'),
  district('1718230', 'Пастдарғом тумани'),

  district('1727401', 'Нурафшон шаҳри', 'CITY'),
  district('1727220', 'Бўстонлиқ тумани'),
  district('1727248', 'Зангиота тумани'),

  district('1730401', 'Фарғона шаҳри', 'CITY'),
  district('1730212', 'Олтиариқ тумани'),

  district('1706401', 'Бухоро шаҳри', 'CITY'),
  district('1733401', 'Урганч шаҳри', 'CITY'),
  district('1735401', 'Нукус шаҳри', 'CITY'),
]
