import { commonSoato, formatDocumentId, nextDocumentId, parseDocumentId } from './documentId'

describe('documentId', () => {
  it('3-ilovadagi namunaviy formatni hosil qiladi', () => {
    expect(formatDocumentId('БР', '1726280', 2026, 1)).toBe('БР–1726280–2026–0001')
  })

  it("o'z formatini qayta o'qiydi, boshqasini rad etadi", () => {
    expect(parseDocumentId('БРЛ–1726–2026–0042')).toEqual({ typeCode: 'БРЛ', soato: '1726', year: 2026, seq: 42 })
    expect(parseDocumentId('БР-1726280-2026-0001')).toBeNull()
    expect(parseDocumentId('БР–17A–2026–0001')).toBeNull()
  })

  it("tartib raqami faqat bir xil TT+SOATO+YIL ichida o'sadi", () => {
    const ids = ['БР–1726280–2026–0001', 'БР–1726280–2026–0003', 'БРЛ–1726280–2026–0009', 'БР–1726280–2025–0007']
    expect(nextDocumentId(ids, 'БР', '1726280', 2026)).toBe('БР–1726280–2026–0004')
    expect(nextDocumentId(ids, 'БР', '1726280', 2027)).toBe('БР–1726280–2027–0001')
    expect(nextDocumentId(ids, 'МР', '1726280', 2026)).toBe('МР–1726280–2026–0001')
  })

  it('bir nechta hududda yuqoriroq SOATO olinadi', () => {
    expect(commonSoato(['1726280'])).toBe('1726280')
    expect(commonSoato(['1726280', '1726290'])).toBe('1726')
    expect(commonSoato(['1726280', '1727220'])).toBe('17')
    expect(() => commonSoato([])).toThrow()
  })
})
