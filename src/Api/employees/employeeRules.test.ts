import {
  approvalDeadline,
  employeeDeadline,
  canDecide,
  isEmployeeEditable,
  normalizePhone,
  validateEmployee,
  validateEmployeeDocument,
} from './employeeRules'

const valid = {
  fullName: 'Aziz Rahimov',
  position: 'Bosh muhandis',
  phone: '+998 90 123-45-67',
  email: 'aziz@example.uz',
  username: 'aziz.r',
}

describe('employeeRules', () => {
  it("telefon raqami bir xil ko'rinishga keltiriladi", () => {
    expect(normalizePhone('+998 90 123-45-67')).toBe('+998901234567')
    expect(normalizePhone('90 1234567')).toBe('+998901234567')
    expect(normalizePhone('998901234567')).toBe('+998901234567')
    expect(normalizePhone('12345')).toBeNull()
    expect(normalizePhone('+7 901 234 56 78')).toBeNull()
  })

  it("to'g'ri ma'lumotda xato yo'q; yaratishda parol majburiy, qayta yuborishda emas", () => {
    expect(validateEmployee({ ...valid, password: 'Parol2026' }, { passwordRequired: true })).toEqual({})
    expect(validateEmployee(valid, { passwordRequired: true })).toEqual({ password: 'REQUIRED' })
    expect(validateEmployee(valid, { passwordRequired: false })).toEqual({})
  })

  it("har bir maydon o'z xato kodini beradi", () => {
    expect(
      validateEmployee(
        { fullName: ' ', position: '', phone: '123', email: 'aziz@', username: '1aziz', password: 'qisqa' },
        { passwordRequired: true },
      ),
    ).toEqual({
      fullName: 'REQUIRED',
      position: 'REQUIRED',
      phone: 'INVALID_PHONE',
      email: 'INVALID_EMAIL',
      username: 'INVALID_USERNAME',
      password: 'WEAK_PASSWORD',
    })
  })

  it('vakolat hujjati: PDF yoki rasm, 10 MB gacha', () => {
    expect(validateEmployeeDocument({ name: 'Buyruq.PDF', size: 1000 })).toBeNull()
    expect(validateEmployeeDocument({ name: 'buyruq.docx', size: 1000 })).toBe('FILE_TYPE_NOT_ALLOWED')
    expect(validateEmployeeDocument({ name: 'buyruq.pdf', size: 0 })).toBe('FILE_EMPTY')
    expect(validateEmployeeDocument({ name: 'buyruq.jpg', size: 11 * 1024 * 1024 })).toBe('FILE_TOO_LARGE')
  })

  it("Markaz 2 ish kunida ko'rib chiqadi (dam olish kunlari hisobga olinmaydi)", () => {
    // 2026-12-11 — juma → 2026-12-15 — seshanba
    expect(approvalDeadline('2026-12-11T10:00:00').toDateString()).toBe(new Date(2026, 11, 15).toDateString())
  })

  it('kutayotgan va rad etilgan xodim tahrirlanadi; qarorni faqat kutayotganiga chiqarish mumkin', () => {
    expect(isEmployeeEditable('PENDING')).toBe(true)
    expect(isEmployeeEditable('REJECTED')).toBe(true)
    expect(isEmployeeEditable('ACTIVE')).toBe(false)
    expect(canDecide('PENDING')).toBe(true)
    expect(canDecide('REJECTED')).toBe(false)
  })

  it('muddat faqat kutayotgan xodimga; dam olish kunlari sanalmaydi', () => {
    const today = new Date(2026, 11, 11) // juma
    // 08.12 (seshanba) + 2 ish kuni = 10.12 — bugun 1 kun kechikkan
    expect(employeeDeadline({ status: 'PENDING', submittedAt: '2026-12-08T11:00:00Z' }, today)?.daysLeft).toBe(-1)
    // 10.12 (payshanba) + 2 = 14.12 (dushanba) — shanba/yakshanba hisobga kirmaydi
    expect(employeeDeadline({ status: 'PENDING', submittedAt: '2026-12-10T09:20:00Z' }, today)?.daysLeft).toBe(1)
    expect(employeeDeadline({ status: 'ACTIVE', submittedAt: '2026-12-10T09:20:00Z' }, today)).toBeNull()
  })
})
