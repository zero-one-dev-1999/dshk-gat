/**
 * Voqea → kimga qanday xabar. Bu backend'ning ishi: kim nimani bilishi kerakligi ruxsat va tashkilotdan
 * aniqlanadi (rol nomidan emas). Sof funksiyalar — seed ham, handlerlar ham ishlatadi.
 */
import { currentDeadline } from '@/Api/applications/deadlineRules'
import type { Application, HistoryEntry } from '@/Api/applications/types'
import type { Permission } from '@/Api/auth/types'
import { DEADLINE_HOLDER, deadlineAlert } from '@/Api/notifications/notificationRules'
import type { Notification, NotificationTarget, NotificationType } from '@/Api/notifications/types'

import type { DbUser } from '../data/seed'
import { permissionsOf } from './rolePermissions'

export interface DbNotification extends Notification {
  userId: string
  /** Takrorlanmasligi kerak bo'lgan xabarlar uchun (muddat ogohlantirishlari) */
  key: string | null
}

const has = (u: DbUser, p: Permission) => permissionsOf(u.roles).includes(p)
const active = (users: DbUser[]) => users.filter((u) => u.status === 'ACTIVE')

/** Ruxsat egalari; `orgId` berilsa — faqat o'sha tashkilotdan */
export const holders = (users: DbUser[], permission: Permission, orgId?: string) =>
  active(users).filter((u) => has(u, permission) && (!orgId || u.organizationId === orgId))

export function build(
  recipients: DbUser[],
  type: NotificationType,
  target: NotificationTarget,
  params: Record<string, string>,
  at: string,
  exceptId?: string,
  key: string | null = null,
): DbNotification[] {
  return recipients
    .filter((u) => u.id !== exceptId)
    .map((u) => ({ id: crypto.randomUUID(), userId: u.id, type, at, readAt: null, target, params, key }))
}

const appParams = (app: Application, entry?: HistoryEntry) => ({
  number: app.number,
  document: app.documentName,
  organization: app.organization.name,
  ...(entry ? { actor: entry.by.fullName, comment: entry.comment ?? '' } : {}),
})

/** Ariza holati o'zgarganda: navbat egalari va tashkilot xabardor bo'ladi */
export function applicationEventNotifications(
  app: Application,
  entry: HistoryEntry,
  users: DbUser[],
): DbNotification[] {
  const target = { kind: 'APPLICATION', id: app.id } as const
  const params = appParams(app, entry)
  const send = (recipients: DbUser[], type: NotificationType) =>
    build(recipients, type, target, params, entry.at, entry.by.id)
  const org = (p: Permission) => holders(users, p, app.organization.id)

  switch (entry.action) {
    case 'SUBMIT':
      return send(holders(users, 'APPLICATION_REVIEW'), 'APPLICATION_SUBMITTED')
    case 'ACCEPT':
      return [
        ...send(org('APPLICATION_READ_OWN'), 'APPLICATION_ACCEPTED'),
        ...send(holders(users, 'SPATIAL_REVIEW'), 'APPLICATION_IN_GIS'),
      ]
    case 'RETURN':
      return send(org('APPLICATION_READ_OWN'), 'APPLICATION_RETURNED')
    case 'GIS_RETURN':
      return send(holders(users, 'APPLICATION_REVIEW'), 'APPLICATION_GIS_RETURNED')
    case 'GIS_APPROVE':
      return send(holders(users, 'APPLICATION_PUBLISH'), 'APPLICATION_GIS_APPROVED')
    case 'PUBLISH':
      return send(org('APPLICATION_READ_OWN'), 'APPLICATION_PUBLISHED')
    default:
      return []
  }
}

/**
 * Foydalanuvchi navbatidagi arizalarning muddat ogohlantirishlari. Kalit holat va unga kirgan vaqtni
 * o'z ichiga oladi: ariza boshqa bosqichga o'tsa, yangi bosqich uchun yangi ogohlantirish chiqadi.
 */
export function deadlineNotifications(user: DbUser, apps: Application[], now: Date): DbNotification[] {
  return apps.flatMap((app) => {
    const permission = DEADLINE_HOLDER[app.status]
    if (!permission || !has(user, permission)) return []
    if (app.status === 'DRAFT' && app.organization.id !== user.organizationId) return []
    const info = currentDeadline(app, now)
    const type = info && deadlineAlert(info.daysLeft)
    if (!info || !type) return []
    const key = `deadline:${app.id}:${app.status}:${app.statusChangedAt}:${type}`
    return build(
      [user],
      type,
      { kind: 'APPLICATION', id: app.id },
      { ...appParams(app), days: String(Math.abs(info.daysLeft)), status: app.status },
      now.toISOString(),
      undefined,
      key,
    )
  })
}

/** Seed: demo arizalar tarixi va kutayotgan xodimlardan — kirgan har bir rolda xabarlar bo'lsin */
export function seedNotifications(
  apps: Application[],
  users: DbUser[],
  orgs: { id: string; name: string }[],
  readBefore: string,
): DbNotification[] {
  const orgName = (id: string) => orgs.find((o) => o.id === id)?.name ?? ''
  const fromHistory = apps.flatMap((app) =>
    app.history.flatMap((entry) => applicationEventNotifications(app, entry, users)),
  )
  const fromEmployees = users.flatMap((u) => {
    if (u.status === 'PENDING' && u.submittedAt) {
      return employeeNotifications(
        u,
        'EMPLOYEE_SUBMITTED',
        users,
        u.submittedAt,
        u.submittedById ?? undefined,
        orgName(u.organizationId),
      )
    }
    if (u.status === 'REJECTED' && u.decidedAt) {
      return employeeNotifications(
        u,
        'EMPLOYEE_REJECTED',
        users,
        u.decidedAt,
        u.decidedById ?? undefined,
        orgName(u.organizationId),
      )
    }
    return []
  })
  return [...fromHistory, ...fromEmployees].map((n) => ({ ...n, readAt: n.at < readBefore ? n.at : null }))
}

/** Xodim yuborildi → tasdiqlovchilarga; qaror → tashkilot adminiga */
export function employeeNotifications(
  employee: DbUser,
  type: Extract<NotificationType, 'EMPLOYEE_SUBMITTED' | 'EMPLOYEE_APPROVED' | 'EMPLOYEE_REJECTED'>,
  users: DbUser[],
  at: string,
  actorId?: string,
  orgName = '',
): DbNotification[] {
  const status = type === 'EMPLOYEE_SUBMITTED' ? 'PENDING' : type === 'EMPLOYEE_APPROVED' ? 'ACTIVE' : 'REJECTED'
  const recipients =
    type === 'EMPLOYEE_SUBMITTED'
      ? holders(users, 'EMPLOYEE_APPROVE')
      : holders(users, 'EMPLOYEE_MANAGE', employee.organizationId)
  return build(
    recipients,
    type,
    { kind: 'EMPLOYEE', id: employee.id, status },
    { employee: employee.fullName, organization: orgName, comment: employee.rejectReason ?? '' },
    at,
    actorId,
  )
}
