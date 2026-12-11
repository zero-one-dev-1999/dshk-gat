/**
 * Loyiha chegarasi (GeoJSON, WGS-84) — import, normallashtirish, tekshiruv va maydon.
 * Sof funksiyalar: xaritadan ham, fayldan ham kelgan chegara shu yerdan o'tadi; mock server ham
 * PATCH'da xuddi shu tekshiruvni qiladi.
 */
import type { BoundaryGeometry, PolygonCoords, Position } from './types'

export type BoundaryError = 'INVALID_JSON' | 'NO_POLYGON' | 'NOT_WGS84' | 'OUTSIDE_UZBEKISTAN' | 'INVALID_RING'

export type BoundaryResult = { ok: true; geometry: BoundaryGeometry } | { ok: false; error: BoundaryError }

/** O'zbekiston chegaralovchi to'rtburchagi (biroz zaxira bilan) — koordinatalar adashib ketmaganini bilish uchun */
const UZ_BBOX = { minLon: 55.5, maxLon: 73.5, minLat: 37, maxLat: 46 }

type GeoJsonLike = { type?: string; coordinates?: unknown; geometry?: unknown; features?: unknown[] }

/** Har qanday GeoJSON'dan (FeatureCollection, Feature, Geometry) poligonlarni yig'adi */
function collectPolygons(node: unknown, out: PolygonCoords[]): void {
  if (!node || typeof node !== 'object') return
  const g = node as GeoJsonLike
  switch (g.type) {
    case 'FeatureCollection':
      g.features?.forEach((f) => collectPolygons(f, out))
      return
    case 'Feature':
      collectPolygons(g.geometry, out)
      return
    case 'GeometryCollection':
      ;(node as { geometries?: unknown[] }).geometries?.forEach((x) => collectPolygons(x, out))
      return
    case 'Polygon':
      out.push(g.coordinates as PolygonCoords)
      return
    case 'MultiPolygon':
      out.push(...(g.coordinates as PolygonCoords[]))
      return
  }
}

const isPosition = (p: unknown): p is Position =>
  Array.isArray(p) && p.length >= 2 && typeof p[0] === 'number' && typeof p[1] === 'number'

function samePoint(a: Position, b: Position) {
  return a[0] === b[0] && a[1] === b[1]
}

/** Halqa yopiq bo'lmasa yopadi; balandlik (z) koordinatasini tashlaydi */
function normalizeRing(ring: unknown): Position[] | null {
  if (!Array.isArray(ring) || !ring.every(isPosition)) return null
  const pts = ring.map((p) => [p[0], p[1]] as Position)
  if (pts.length && !samePoint(pts[0], pts[pts.length - 1])) pts.push(pts[0])
  // Yopiq halqa kamida 3 ta har xil nuqta + takrorlangan birinchi nuqta
  return pts.length >= 4 ? pts : null
}

export function validateBoundary(geometry: BoundaryGeometry): BoundaryError | null {
  if (!geometry.coordinates.length) return 'NO_POLYGON'
  const points = geometry.coordinates.flat(2)
  // Metrda (masalan UTM yoki Web Mercator) kelgan koordinatalar gradus oralig'idan chiqib ketadi
  if (points.some(([lon, lat]) => Math.abs(lon) > 180 || Math.abs(lat) > 90)) return 'NOT_WGS84'
  const inside = ([lon, lat]: Position) =>
    lon >= UZ_BBOX.minLon && lon <= UZ_BBOX.maxLon && lat >= UZ_BBOX.minLat && lat <= UZ_BBOX.maxLat
  if (!points.every(inside)) return 'OUTSIDE_UZBEKISTAN'
  return null
}

export function normalizeBoundary(input: unknown): BoundaryResult {
  const polygons: PolygonCoords[] = []
  collectPolygons(input, polygons)
  if (!polygons.length) return { ok: false, error: 'NO_POLYGON' }

  const coordinates: PolygonCoords[] = []
  for (const polygon of polygons) {
    if (!Array.isArray(polygon) || !polygon.length) return { ok: false, error: 'INVALID_RING' }
    const rings = polygon.map(normalizeRing)
    if (rings.some((r) => r === null)) return { ok: false, error: 'INVALID_RING' }
    coordinates.push(rings as Position[][])
  }

  const geometry: BoundaryGeometry = { type: 'MultiPolygon', coordinates }
  const error = validateBoundary(geometry)
  return error ? { ok: false, error } : { ok: true, geometry }
}

export function parseBoundaryFile(text: string): BoundaryResult {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, error: 'INVALID_JSON' }
  }
  return normalizeBoundary(json)
}

const EARTH_RADIUS = 6378137
const rad = (d: number) => (d * Math.PI) / 180

/** Sferadagi halqa maydoni, m² (ishorasi yo'nalishga bog'liq) */
function ringArea(ring: Position[]): number {
  let total = 0
  for (let i = 0; i < ring.length - 1; i++) {
    const [lon1, lat1] = ring[i]
    const [lon2, lat2] = ring[i + 1]
    total += rad(lon2 - lon1) * (2 + Math.sin(rad(lat1)) + Math.sin(rad(lat2)))
  }
  return (total * EARTH_RADIUS * EARTH_RADIUS) / 2
}

/** Geodezik maydon, gektar: tashqi halqa minus teshiklar */
export function boundaryAreaHa(geometry: BoundaryGeometry): number {
  const m2 = geometry.coordinates.reduce((sum, [outer, ...holes]) => {
    return sum + Math.abs(ringArea(outer)) - holes.reduce((h, ring) => h + Math.abs(ringArea(ring)), 0)
  }, 0)
  return Math.round((m2 / 10_000) * 100) / 100
}
