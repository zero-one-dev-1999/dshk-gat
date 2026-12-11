import type { Notification } from '@/Api/notifications/types'

import { groupByDay, notificationPath } from './notificationView'

const n = (at: string, over: Partial<Notification> = {}): Notification => ({
  id: at,
  type: 'APPLICATION_SUBMITTED',
  at,
  readAt: null,
  target: { kind: 'APPLICATION', id: 'app-1' },
  params: {},
  ...over,
})

describe('bildirishnoma ko‘rinishi', () => {
  it('havola xabar turi va obyektiga qarab', () => {
    expect(notificationPath(n('2026-12-11T10:00:00'))).toBe('/applications/app-1')
    expect(
      notificationPath(
        n('x', { type: 'EMPLOYEE_SUBMITTED', target: { kind: 'EMPLOYEE', id: 'u', status: 'PENDING' } }),
      ),
    ).toBe('/employees?tab=PENDING')
    expect(notificationPath(n('x', { type: 'ADMIN_ASSIGNED', target: { kind: 'ORGANIZATION', id: 'o' } }))).toBe(
      '/employees',
    )
  })

  it("kunlar bo'yicha guruhlar: bugun, kecha, oldinroq", () => {
    const now = new Date(2026, 11, 11, 15)
    const groups = groupByDay(
      [
        n(new Date(2026, 11, 11, 9).toISOString()),
        n(new Date(2026, 11, 11, 8).toISOString()),
        n(new Date(2026, 11, 10, 18).toISOString()),
        n(new Date(2026, 11, 3, 12).toISOString()),
      ],
      now,
    )
    expect(groups.map((g) => [g.day, g.items.length])).toEqual([
      ['today', 2],
      ['yesterday', 1],
      ['earlier', 1],
    ])
    expect(groups[2].date).toBe('2026-12-03')
  })
})
