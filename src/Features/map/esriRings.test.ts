import type { Position } from '@/Api/applications/types'

import { fromEsriRings, signedArea, toEsriRings } from './esriRings'

const ccwSquare: Position[] = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
  [0, 0],
]
const ccwHole: Position[] = [
  [2, 2],
  [4, 2],
  [4, 4],
  [2, 4],
  [2, 2],
]

describe('esriRings', () => {
  it("GeoJSON tashqi halqasi ArcGIS uchun strelka bo'yicha, teshik qarshi bo'ladi", () => {
    const [outer, hole] = toEsriRings([ccwSquare, [...ccwHole].reverse()])
    expect(signedArea(outer)).toBeLessThan(0)
    expect(signedArea(hole)).toBeGreaterThan(0)
  })

  it('ArcGIS halqalari GeoJSON MultiPolygon ga qaytadi (teshik oldingi poligonga)', () => {
    const esri = [[...ccwSquare].reverse(), ccwHole, [...ccwSquare].reverse().map(([x, y]) => [x + 20, y] as Position)]
    const geo = fromEsriRings(esri)!
    expect(geo.coordinates).toHaveLength(2)
    expect(geo.coordinates[0]).toHaveLength(2)
    expect(signedArea(geo.coordinates[0][0])).toBeGreaterThan(0)
    expect(signedArea(geo.coordinates[0][1])).toBeLessThan(0)
  })

  it("bo'sh yoki yaroqsiz halqalardan null", () => {
    expect(fromEsriRings([])).toBeNull()
    expect(
      fromEsriRings([
        [
          [0, 0],
          [1, 1],
        ],
      ]),
    ).toBeNull()
  })

  it('aylanma: GeoJSON → ArcGIS → GeoJSON', () => {
    const back = fromEsriRings(toEsriRings([ccwSquare, [...ccwHole].reverse()]))!
    expect(back.coordinates[0][0]).toEqual(ccwSquare)
  })
})
