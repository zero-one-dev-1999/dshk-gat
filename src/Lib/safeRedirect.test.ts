import { safeRedirect } from './safeRedirect'

describe('safeRedirect', () => {
  it("ilova ichidagi yo'lni qaytaradi", () => {
    expect(safeRedirect('/references?tab=layers')).toBe('/references?tab=layers')
  })

  it('tashqi va noaniq manzillarni rad etadi', () => {
    expect(safeRedirect(null)).toBe('/')
    expect(safeRedirect('https://evil.example')).toBe('/')
    expect(safeRedirect('//evil.example')).toBe('/')
    expect(safeRedirect('/\\evil.example')).toBe('/')
    expect(safeRedirect('javascript:alert(1)')).toBe('/')
  })
})
