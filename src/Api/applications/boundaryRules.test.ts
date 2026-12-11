import { boundaryAreaHa, normalizeBoundary, parseBoundaryFile } from './boundaryRules'

// Toshkent, Olmazor atrofidagi ~1 km x ~1 km kvadrat (ochiq halqa — yopilishi kerak)
const square = [
  [69.2, 41.35],
  [69.212, 41.35],
  [69.212, 41.359],
  [69.2, 41.359],
]

describe('normalizeBoundary', () => {
  it('Polygon, Feature va FeatureCollection bitta MultiPolygon ga aylanadi', () => {
    const polygon = { type: 'Polygon', coordinates: [square] }
    const fc = {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: {}, geometry: polygon },
        { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [69, 41] } },
        { type: 'Feature', properties: {}, geometry: polygon },
      ],
    }
    const result = normalizeBoundary(fc)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.geometry.type).toBe('MultiPolygon')
    expect(result.geometry.coordinates).toHaveLength(2)
    const ring = result.geometry.coordinates[0][0]
    expect(ring).toHaveLength(5)
    expect(ring[0]).toEqual(ring[4])
  })

  it('balandlik (z) koordinatasi tashlanadi', () => {
    const result = normalizeBoundary({ type: 'Polygon', coordinates: [square.map(([x, y]) => [x, y, 450])] })
    expect(result.ok && result.geometry.coordinates[0][0][0]).toEqual([69.2, 41.35])
  })

  it('xatolarni kod bilan qaytaradi', () => {
    expect(parseBoundaryFile('{not json')).toEqual({ ok: false, error: 'INVALID_JSON' })
    expect(normalizeBoundary({ type: 'Point', coordinates: [69, 41] })).toEqual({ ok: false, error: 'NO_POLYGON' })
    expect(
      normalizeBoundary({
        type: 'Polygon',
        coordinates: [
          [
            [69, 41],
            [69.1, 41],
          ],
        ],
      }),
    ).toEqual({ ok: false, error: 'INVALID_RING' })
    // UTM (metr) koordinatalari
    expect(
      normalizeBoundary({
        type: 'Polygon',
        coordinates: [
          [
            [517000, 4577000],
            [518000, 4577000],
            [518000, 4578000],
          ],
        ],
      }),
    ).toEqual({ ok: false, error: 'NOT_WGS84' })
    // Parij
    expect(
      normalizeBoundary({
        type: 'Polygon',
        coordinates: [
          [
            [2.3, 48.8],
            [2.4, 48.8],
            [2.4, 48.9],
          ],
        ],
      }),
    ).toEqual({ ok: false, error: 'OUTSIDE_UZBEKISTAN' })
  })
})

describe('boundaryAreaHa', () => {
  it('~1 km² kvadrat ~100 ga, teshik maydondan ayriladi', () => {
    const result = normalizeBoundary({ type: 'Polygon', coordinates: [square] })
    if (!result.ok) throw new Error(result.error)
    const area = boundaryAreaHa(result.geometry)
    // 0.012° uzunlik × cos(41.35°) ≈ 1003 m; 0.009° kenglik ≈ 1001 m
    expect(area).toBeGreaterThan(98)
    expect(area).toBeLessThan(102)

    const hole = [
      [69.203, 41.352],
      [69.206, 41.352],
      [69.206, 41.355],
      [69.203, 41.355],
    ]
    const withHole = normalizeBoundary({ type: 'Polygon', coordinates: [square, hole] })
    if (!withHole.ok) throw new Error(withHole.error)
    expect(boundaryAreaHa(withHole.geometry)).toBeLessThan(area)
  })
})
