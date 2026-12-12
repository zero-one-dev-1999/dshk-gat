import { A, B, C, TODAY } from '@/Api/analytics/testApps'

import { consolidatedReport, defaultReportPeriod, periodTypeOf, reportPeriodKeys, reportRange } from './reportRules'

const OPTS = {
  today: TODAY,
  regionCodes: ['1703', '1706', '1726'],
  documentTypeCodes: ['БР', 'МР'],
}

describe('hisobot davrlari', () => {
  it('kalit turini taniydi', () => {
    expect(periodTypeOf('2026-11')).toBe('month')
    expect(periodTypeOf('2026-Q4')).toBe('quarter')
    expect(periodTypeOf('2026')).toBe('year')
    expect(periodTypeOf('2026-13')).toBeNull()
    expect(periodTypeOf('2026-Q5')).toBeNull()
  })

  it("tugagan davr to'liq, taqqoslash — oldingi to'liq davr", () => {
    expect(reportRange('2026-11', TODAY)).toEqual({
      type: 'month',
      from: '2026-11-01',
      to: '2026-11-30',
      complete: true,
      previousFrom: '2026-10-01',
      previousTo: '2026-10-31',
    })
    // Fevral qisqa: mart bilan taqqoslash fevral oxirida tugaydi
    expect(reportRange('2026-03', TODAY)).toMatchObject({ previousFrom: '2026-02-01', previousTo: '2026-02-28' })
  })

  it('tugamagan davr bugun bilan kesiladi va oldingi davrning shu qismi bilan taqqoslanadi', () => {
    expect(reportRange('2026-12', TODAY)).toMatchObject({
      to: '2026-12-11',
      complete: false,
      previousFrom: '2026-11-01',
      previousTo: '2026-11-11',
    })
    expect(reportRange('2026-Q4', TODAY)).toMatchObject({
      from: '2026-10-01',
      to: '2026-12-11',
      previousFrom: '2026-07-01',
      previousTo: '2026-09-11',
    })
  })

  it("kelajakdagi va tizim ishga tushgunga qadar bo'lgan davr uchun hisobot yo'q", () => {
    expect(reportRange('2027-01', TODAY)).toBeNull()
    expect(reportRange('2025-12', TODAY)).toBeNull()
    expect(reportRange('2025', TODAY)).toBeNull()
    expect(reportRange('abc', TODAY)).toBeNull()
  })

  it("tanlash ro'yxati yangisidan boshlanadi; standart — oxirgi tugagan davr", () => {
    expect(reportPeriodKeys('quarter', TODAY)).toEqual(['2026-Q4', '2026-Q3', '2026-Q2', '2026-Q1'])
    expect(reportPeriodKeys('month', TODAY)).toHaveLength(12)
    expect(reportPeriodKeys('year', TODAY)).toEqual(['2026'])
    expect(defaultReportPeriod('month', TODAY)).toBe('2026-11')
    expect(defaultReportPeriod('quarter', TODAY)).toBe('2026-Q3')
    // Tugagan yil hali yo'q — joriy yil
    expect(defaultReportPeriod('year', TODAY)).toBe('2026')
  })
})

describe("yig'ma hisobot", () => {
  it('joriy oy: oqim, hududlar, reyestr va hozir kechikayotganlar', () => {
    const r = consolidatedReport([A, B, C], { ...OPTS, period: '2026-12' })!
    // Qayta yuborish "kelib tushgan" emas — faqat birinchi yuborish
    expect(r.current).toMatchObject({ received: 2, registered: 1, returned: 0, published: 1 })
    expect(r.registryTotal).toBe(1)

    // B Markazda 6 ish kunidan beri (ochiq), A ning ikkinchi ko'rib chiqishi 4 kun; C bloklangan — hisoblanmaydi
    expect(r.violations.map((v) => [v.number, v.stage, v.days, v.finishedAt === null])).toEqual([
      ['A-2026-b', 'CENTER_REVIEW', 6, true],
      ['A-2026-a', 'CENTER_REVIEW', 4, false],
    ])

    const region = (code: string) => r.regions.find((x) => x.code === code)
    expect(region('1726')).toMatchObject({ received: 1, registered: 1, published: 1, violations: 1, registryTotal: 1 })
    expect(region('1706')).toMatchObject({ received: 1, violations: 1, registryTotal: 0 })
    // Faoliyatsiz viloyat ham jadvalda (bo'shliq ham ma'lumot)
    expect(region('1703')).toMatchObject({ received: 0, registryTotal: 0 })
    expect(r.regions[0].code).not.toBe('1703')

    expect(r.documentTypes.find((d) => d.code === 'БР')).toMatchObject({ registered: 1, published: 1 })
  })

  it('tugagan oy: kech yuborish tashkilotga yoziladi, ochiq bosqichlar buzilish sifatida olinmaydi', () => {
    const r = consolidatedReport([A, B, C], { ...OPTS, period: '2026-11' })!
    expect(r.complete).toBe(true)
    expect(r.current).toMatchObject({ received: 1, returned: 1, published: 0 })
    // A 2026-12-10 da joylangan — noyabr oxiridagi reyestrga kirmaydi
    expect(r.registryTotal).toBe(0)
    expect(r.violations.map((v) => [v.stage, v.days])).toEqual([['SUBMISSION', 12]])
    expect(r.organizations).toEqual([expect.objectContaining({ id: 'org-a', received: 1, lateSubmissions: 1 })])
    expect(r.returnReasons).toEqual(
      expect.arrayContaining([
        { reason: 'MISMATCH', count: 1 },
        { reason: 'INCOMPLETE', count: 1 },
      ]),
    )
  })

  it('taqqoslash oldingi oyning shu qismi bilan', () => {
    const r = consolidatedReport([A, B, C], { ...OPTS, period: '2026-12' })!
    // 1–11 noyabrda voqea yo'q (A 26-noyabrda yuborilgan)
    expect(r.previous).toMatchObject({ received: 0, returned: 0 })
  })

  it("noto'g'ri davr — null", () => {
    expect(consolidatedReport([A], { ...OPTS, period: '2027-01' })).toBeNull()
  })
})
