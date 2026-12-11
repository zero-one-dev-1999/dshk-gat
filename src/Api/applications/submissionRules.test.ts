import { isFutureDate, missingForSubmit, submissionDeadline, validateFile } from './submissionRules'
import type { ApplicationFile, BoundaryGeometry } from './types'

const file = (kind: ApplicationFile['kind']): ApplicationFile => ({
  id: kind,
  kind,
  name: 'a.pdf',
  size: 10,
  mimeType: 'application/pdf',
  uploadedAt: '2026-12-11T00:00:00Z',
})
const boundary: BoundaryGeometry = {
  type: 'MultiPolygon',
  coordinates: [
    [
      [
        [69.2, 41.3],
        [69.3, 41.3],
        [69.3, 41.4],
        [69.2, 41.3],
      ],
    ],
  ],
}

describe('missingForSubmit', () => {
  it("bo'sh qoralamada hammasi yetishmaydi", () => {
    expect(
      missingForSubmit({
        documentName: ' ',
        documentTypeCode: '',
        soatoCode: '',
        approvedAt: '',
        decisionNumber: '',
        files: [],
        boundary: null,
      }),
    ).toEqual([
      'DOCUMENT_NAME',
      'DOCUMENT_TYPE',
      'SOATO',
      'APPROVED_AT',
      'DECISION_NUMBER',
      'FILE_MAIN_DRAWING',
      'FILE_EXPLANATORY_NOTE',
      'FILE_APPROVAL_DOCUMENT',
      'BOUNDARY',
    ])
  })

  it("to'liq ariza yuborishga tayyor", () => {
    expect(
      missingForSubmit({
        documentName: 'Olmazor tumani bosh rejasi',
        documentTypeCode: 'БР',
        soatoCode: '1726280',
        approvedAt: '2026-12-01',
        decisionNumber: '123',
        files: [file('MAIN_DRAWING'), file('EXPLANATORY_NOTE'), file('APPROVAL_DOCUMENT')],
        boundary,
      }),
    ).toEqual([])
  })
})

describe('muddat va sana', () => {
  it('yuborish muddati — tasdiqlangandan keyin 10 ish kuni', () => {
    // 2026-12-01 seshanba → 10 ish kuni → 2026-12-15 seshanba
    expect(submissionDeadline('2026-12-01')).toEqual(new Date(2026, 11, 15))
    expect(submissionDeadline('')).toBeNull()
  })

  it('kelajakdagi sana aniqlanadi, bugungi sana ruxsat', () => {
    const today = new Date(2026, 11, 11, 15, 0)
    expect(isFutureDate('2026-12-11', today)).toBe(false)
    expect(isFutureDate('2026-12-12', today)).toBe(true)
  })
})

describe('validateFile', () => {
  it('kengaytma va hajm tekshiriladi', () => {
    expect(validateFile('MAIN_DRAWING', { name: 'Reja.PDF', size: 100 })).toBeNull()
    expect(validateFile('APPROVAL_DOCUMENT', { name: 'qaror.docx', size: 100 })).toBe('FILE_TYPE_NOT_ALLOWED')
    expect(validateFile('EXPLANATORY_NOTE', { name: 'xat.pdf', size: 0 })).toBe('FILE_EMPTY')
    expect(validateFile('APPROVAL_DOCUMENT', { name: 'q.pdf', size: 21 * 1024 * 1024 })).toBe('FILE_TOO_LARGE')
  })
})
