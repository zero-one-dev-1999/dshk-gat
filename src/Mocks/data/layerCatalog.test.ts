import { LAYER_CATALOG } from './layerCatalog'

describe('LAYER_CATALOG (2-ilova)', () => {
  const { layers, commonFields } = LAYER_CATALOG

  it('21 ta fazoviy qatlam va 1 ta jadval', () => {
    expect(layers.filter((l) => l.geometryType !== 'Table')).toHaveLength(21)
    expect(layers.filter((l) => l.geometryType === 'Table')).toHaveLength(1)
  })

  it('qatlam nomlari takrorlanmaydi', () => {
    const names = layers.map((l) => l.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it("qatlam ichida maydon nomlari takrorlanmaydi va umumiy maydonlar bilan to'qnashmaydi", () => {
    const common = new Set(commonFields.map((f) => f.name))
    for (const layer of layers) {
      const names = layer.fields.map((f) => f.name)
      expect(new Set(names).size, layer.name).toBe(names.length)
      expect(
        names.filter((n) => common.has(n)),
        layer.name,
      ).toEqual([])
    }
  })

  it("kodlangan qiymatlar bo'sh emas va kodlari takrorlanmaydi", () => {
    for (const f of [...commonFields, ...layers.flatMap((l) => l.fields)]) {
      if (!f.domain) continue
      expect(f.domain.length, f.name).toBeGreaterThan(0)
      const codes = f.domain.map((d) => d.code)
      expect(new Set(codes).size, f.name).toBe(codes.length)
    }
  })
})
