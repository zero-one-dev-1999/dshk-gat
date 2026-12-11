import { clearReviewDraft, loadReviewDraft, saveReviewDraft } from './reviewDraft'

const ref = { userId: 'u-markaz', appId: 'app-0003', version: '2026-12-09T09:00:00Z' }

describe('reviewDraft', () => {
  beforeEach(() => localStorage.clear())

  it('saqlangan belgilar qaytib keladi', () => {
    saveReviewDraft(ref, { INCOMPLETE: 'ok', MISMATCH: 'issue' })
    expect(loadReviewDraft(ref)).toEqual({ INCOMPLETE: 'ok', MISMATCH: 'issue' })
  })

  it("ariza qayta yuborilgan bo'lsa (boshqa versiya) eski belgilar ko'rsatilmaydi", () => {
    saveReviewDraft(ref, { INCOMPLETE: 'ok' })
    expect(loadReviewDraft({ ...ref, version: '2026-12-15T10:00:00Z' })).toEqual({})
  })

  it("qoralama shaxsiy: boshqa xodim ko'rmaydi", () => {
    saveReviewDraft(ref, { INCOMPLETE: 'ok' })
    expect(loadReviewDraft({ ...ref, userId: 'u-boshqa' })).toEqual({})
  })

  it("hamma belgi olib tashlansa yoki qaror qilinsa, yozuv o'chadi", () => {
    saveReviewDraft(ref, { INCOMPLETE: 'ok' })
    saveReviewDraft(ref, { INCOMPLETE: undefined })
    expect(localStorage.length).toBe(0)

    saveReviewDraft(ref, { INCOMPLETE: 'ok' })
    clearReviewDraft(ref)
    expect(loadReviewDraft(ref)).toEqual({})
  })

  it('buzilgan yoki notanish yozuv sahifani buzmaydi', () => {
    localStorage.setItem('dshk:review-draft:u-markaz:app-0003', '{buzilgan')
    expect(loadReviewDraft(ref)).toEqual({})
    localStorage.setItem(
      'dshk:review-draft:u-markaz:app-0003',
      JSON.stringify({ version: ref.version, checks: { INCOMPLETE: 'ok', FOO: 'ok', MISMATCH: 'maybe' } }),
    )
    expect(loadReviewDraft(ref)).toEqual({ INCOMPLETE: 'ok' })
  })
})
