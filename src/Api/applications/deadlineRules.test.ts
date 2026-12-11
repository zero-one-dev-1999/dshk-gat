import { currentDeadline } from './deadlineRules'

// 2026-12-11 — juma
const today = new Date(2026, 11, 11, 10, 0)

describe('currentDeadline', () => {
  it('qoralama: tasdiqlangan sanadan 10 ish kuni', () => {
    const info = currentDeadline({ status: 'DRAFT', approvedAt: '2026-12-09', statusChangedAt: '' }, today)
    expect(info?.due).toEqual(new Date(2026, 11, 23))
    expect(info?.daysLeft).toBe(8)
  })

  it('Markaz bosqichi: 3 ish kuni, kechiksa manfiy', () => {
    const info = currentDeadline(
      { status: 'SUBMITTED', approvedAt: '2026-12-01', statusChangedAt: '2026-12-03T09:00:00' },
      today,
    )
    // 03.12 (chorshanba) + 3 ish kuni = 08.12 (seshanba); bugun juma — 3 ish kuni kechikkan
    expect(info?.daysLeft).toBe(-3)
  })

  it("qaytarilgan, yakunlangan va sanasiz qoralamada muddat yo'q", () => {
    expect(currentDeadline({ status: 'RETURNED', approvedAt: '', statusChangedAt: '2026-12-01' }, today)).toBeNull()
    expect(currentDeadline({ status: 'PUBLISHED', approvedAt: '', statusChangedAt: '2026-12-01' }, today)).toBeNull()
    expect(currentDeadline({ status: 'DRAFT', approvedAt: '', statusChangedAt: '' }, today)).toBeNull()
  })
})
