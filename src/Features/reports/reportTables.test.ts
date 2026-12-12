import type { TFunction } from 'i18next'

import { A, B, C, TODAY } from '@/Api/analytics/testApps'
import { consolidatedReport } from '@/Api/reports/reportRules'

import { buildReportSections, periodLabel } from './reportTables'

// Kalit va parametrlar matnga aylanadi — qaysi tarjima ishlatilgani ko'rinadi
const t = ((key: string, opts?: Record<string, unknown>) =>
  opts ? `${key}(${Object.values(opts).join(',')})` : key) as unknown as TFunction

const labels = { t, regionName: (c: string) => `R${c}`, documentTypeName: (c: string) => `T${c}` }
const report = consolidatedReport([A, B, C], {
  period: '2026-12',
  today: TODAY,
  regionCodes: ['1703', '1706', '1726'],
  documentTypeCodes: ['БР', 'МР'],
})!
const sections = buildReportSections(report, labels)
const section = (id: string) => sections.find((s) => s.id === id)!

describe('hisobot jadvallari', () => {
  it('davr nomi turga qarab', () => {
    expect(periodLabel('2026-11', t)).toBe('Reports.monthLabel(analytics.monthLong.m11,2026)')
    expect(periodLabel('2026-Q4', t)).toBe('reports.quarterLabel(4,2026)')
    expect(periodLabel('2026', t)).toBe('reports.yearLabel(2026)')
  })

  it("har bir qatorda sarlavhadagicha ustun; 'Jami' qatori ustunlar yig'indisi", () => {
    for (const s of sections) {
      for (const r of s.rows) expect(r, s.id).toHaveLength(s.head.length)
      if (s.total) expect(s.total, s.id).toHaveLength(s.head.length)
    }
    const regions = section('regions')
    for (let col = 1; col < regions.head.length; col++)
      expect(regions.total![col]).toBe(regions.rows.reduce((sum, r) => sum + (r[col] as number), 0))
  })

  it("kichik asosdan o'zgarish foizi hisoblanmaydi; ulushlar farqi foiz bandida", () => {
    const kpis = section('kpis')
    // Oldingi davrda 0 ta — foiz chalg'itadi
    expect(kpis.rows[0]).toEqual(['reports.cols.received', 2, 0, null])
    // Taqqoslash davrida yakunlangan bosqich yo'q — ulush ham, farq ham yo'q
    expect(kpis.rows[4][2]).toBeNull()
    expect(kpis.rows[4][3]).toBeNull()
  })

  it("muddat buzilishi: tugamagan bosqich 'davom etmoqda', sanalar sana katagida", () => {
    const [open, done] = section('violations').rows
    expect(open[4]).toBe('reports.cols.ongoing')
    expect(open[3]).toEqual({ date: expect.any(String) })
    expect(done[4]).toEqual({ date: expect.any(String) })
  })
})
