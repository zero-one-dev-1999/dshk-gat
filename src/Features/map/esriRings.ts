/**
 * GeoJSON ↔ ArcGIS halqalari. Ikkalasida halqa yo'nalishi teskari:
 *  - GeoJSON (RFC 7946): tashqi halqa soat strelkasiga qarshi, teshik — strelka bo'yicha;
 *  - ArcGIS: tashqi halqa strelka bo'yicha, teshik — qarshi.
 * Noto'g'ri yo'nalishdagi tashqi halqani ArcGIS teshik deb hisoblaydi va chizmaydi.
 */
import type { BoundaryGeometry, PolygonCoords, Position } from '@/Api/applications/types'

/** Shoelace: musbat — soat strelkasiga qarshi (x o'ngga, y yuqoriga) */
export function signedArea(ring: Position[]): number {
  let sum = 0
  for (let i = 0; i < ring.length - 1; i++) sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
  return sum / 2
}

const oriented = (ring: Position[], ccw: boolean) => (signedArea(ring) > 0 === ccw ? ring : [...ring].reverse())

/** Bitta GeoJSON poligon → ArcGIS halqalari */
export function toEsriRings(polygon: PolygonCoords): Position[][] {
  const [outer, ...holes] = polygon
  return [oriented(outer, false), ...holes.map((h) => oriented(h, true))]
}

/** ArcGIS halqalari (bir yoki bir nechta grafikdan) → GeoJSON MultiPolygon */
export function fromEsriRings(rings: Position[][]): BoundaryGeometry | null {
  const polygons: PolygonCoords[] = []
  for (const ring of rings) {
    if (ring.length < 4) continue
    const isHole = signedArea(ring) > 0
    if (isHole && polygons.length) polygons[polygons.length - 1].push(oriented(ring, false))
    else polygons.push([oriented(ring, true)])
  }
  return polygons.length ? { type: 'MultiPolygon', coordinates: polygons } : null
}
