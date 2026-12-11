import { addWorkDays, isWorkDay, workDaysBetween } from './workdays'

// 2026-12-11 — juma
const FRIDAY = new Date(2026, 11, 11, 15, 30)

describe('workdays', () => {
  it('shanba va yakshanba ish kuni emas', () => {
    expect(isWorkDay(new Date(2026, 11, 12))).toBe(false)
    expect(isWorkDay(new Date(2026, 11, 13))).toBe(false)
    expect(isWorkDay(new Date(2026, 11, 14))).toBe(true)
  })

  it('jumadan 3 ish kuni — keyingi chorshanba', () => {
    expect(addWorkDays(FRIDAY, 3)).toEqual(new Date(2026, 11, 16))
  })

  it('jumadan 1 ish kuni — dushanba', () => {
    expect(addWorkDays(FRIDAY, 1)).toEqual(new Date(2026, 11, 14))
  })

  it('bayram kuni hisobga olinmaydi', () => {
    const holiday = (d: Date) => d.getDate() === 14 && d.getMonth() === 11
    expect(addWorkDays(FRIDAY, 1, holiday)).toEqual(new Date(2026, 11, 15))
  })

  it('qolgan va kechikkan ish kunlari', () => {
    expect(workDaysBetween(FRIDAY, new Date(2026, 11, 16))).toBe(3)
    expect(workDaysBetween(FRIDAY, FRIDAY)).toBe(0)
    expect(workDaysBetween(new Date(2026, 11, 16), FRIDAY)).toBe(-3)
  })
})
