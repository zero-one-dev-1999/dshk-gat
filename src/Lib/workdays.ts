/**
 * Ish kunlari hisobi — Nizomdagi muddatlar ish kunida berilgan
 * (ariza: 10 ish kuni, Markaz: 3 ish kuni, fazoviy ma'lumot: 5 ish kuni, tasdiqlash: 1 ish kuni).
 *
 * Hozircha faqat shanba-yakshanba dam olish deb hisoblanadi. Bayram kunlari va ko'chirilgan
 * ish kunlari ro'yxati backend'dan (ishlab chiqarish kalendari) kelishi kerak — ochiq savol.
 */
import { addDays, differenceInCalendarDays, isWeekend, startOfDay } from 'date-fns'

export type HolidayChecker = (date: Date) => boolean

const noHolidays: HolidayChecker = () => false

export function isWorkDay(date: Date, isHoliday: HolidayChecker = noHolidays) {
  return !isWeekend(date) && !isHoliday(date)
}

/** `from` sanasidan keyin `count` ish kuni o'tgan sana (from kunining o'zi hisoblanmaydi). */
export function addWorkDays(from: Date, count: number, isHoliday: HolidayChecker = noHolidays): Date {
  let date = startOfDay(from)
  let left = count
  while (left > 0) {
    date = addDays(date, 1)
    if (isWorkDay(date, isHoliday)) left--
  }
  return date
}

/**
 * `from` dan `to` gacha qolgan ish kunlari. `to` o'tib ketgan bo'lsa manfiy son
 * (necha ish kuni kechikkani).
 */
export function workDaysBetween(from: Date, to: Date, isHoliday: HolidayChecker = noHolidays): number {
  const a = startOfDay(from)
  const b = startOfDay(to)
  const sign = b >= a ? 1 : -1
  const [start, end] = sign === 1 ? [a, b] : [b, a]
  let count = 0
  for (let i = 1; i <= differenceInCalendarDays(end, start); i++) {
    if (isWorkDay(addDays(start, i), isHoliday)) count++
  }
  return sign * count
}
