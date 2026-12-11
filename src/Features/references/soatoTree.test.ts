import type { SoatoUnit } from '@/Api/references/types'

import { soatoTree } from './soatoTree'

const units: SoatoUnit[] = [
  { code: '1726', name: 'Toshkent shahri', level: 'REGION', parentCode: null },
  { code: '1718', name: 'Samarqand viloyati', level: 'REGION', parentCode: null },
  { code: '1726290', name: 'Chilonzor tumani', level: 'DISTRICT', parentCode: '1726' },
  { code: '1726280', name: 'Olmazor tumani', level: 'DISTRICT', parentCode: '1726' },
  { code: '1718401', name: 'Samarqand shahri', level: 'CITY', parentCode: '1718' },
]

describe('soatoTree', () => {
  it('viloyat ostida tumanlar kod tartibida', () => {
    expect(soatoTree(units).map((u) => u.code)).toEqual(['1726', '1726280', '1726290', '1718', '1718401'])
  })

  it('tuman topilsa viloyati ham chiqadi', () => {
    expect(soatoTree(units, 'olmazor').map((u) => u.code)).toEqual(['1726', '1726280'])
    expect(soatoTree(units, '1718401').map((u) => u.code)).toEqual(['1718', '1718401'])
  })

  it('viloyat topilsa barcha tumanlari bilan', () => {
    expect(soatoTree(units, 'toshkent').map((u) => u.code)).toEqual(['1726', '1726280', '1726290'])
  })

  it("hech narsa topilmasa bo'sh", () => {
    expect(soatoTree(units, 'xyz')).toEqual([])
  })
})
