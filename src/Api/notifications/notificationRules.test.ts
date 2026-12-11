import { deadlineAlert } from './notificationRules'

describe('muddat ogohlantirishi', () => {
  it("ertaga yoki bugun — ogohlantirish, o'tgan — kechikish, uzoq — yo'q", () => {
    expect(deadlineAlert(2)).toBeNull()
    expect(deadlineAlert(1)).toBe('DEADLINE_SOON')
    expect(deadlineAlert(0)).toBe('DEADLINE_SOON')
    expect(deadlineAlert(-1)).toBe('DEADLINE_OVERDUE')
  })
})
