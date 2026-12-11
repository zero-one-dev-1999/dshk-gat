/**
 * Tashkilotlar API shartnomasi (Nizomning 19–25-bandlari, rahbar qarori 2026-12-11).
 *
 *   GET  ro'yxat — barcha tashkilotlar bilan ishlaydiganlarga (filtrlar uchun ham)
 *   qolgani — ORGANIZATION_MANAGE (tizim administratori)
 *
 * Xato kodlari:
 *   404 NOT_FOUND; 403 FORBIDDEN
 *   409 TIN_TAKEN (errors.tin), USERNAME_TAKEN (errors['admin.username'] yoki errors.username),
 *       INVALID_TRANSITION (bloklangan tashkilotni yana bloklash va h.k.)
 *   400 VALIDATION_FAILED (errors: maydon → kodlar; admin maydonlari `admin.` prefiksi bilan),
 *       COMMENT_REQUIRED (bloklash sababi), EMPLOYEE_NOT_ELIGIBLE (admin qilib bo'lmaydigan xodim)
 */
import { delay, http, HttpResponse } from 'msw'

import { isBlockable } from '@/Api/applications/applicationRules'
import type { Application, HistoryEntry } from '@/Api/applications/types'
import type { OrganizationType, Permission } from '@/Api/auth/types'
import { normalizePhone, validateEmployee, validateEmployeeDocument } from '@/Api/employees/employeeRules'
import type { EmployeeFields } from '@/Api/employees/types'
import { canBlock, canUnblock, inSoato, validateOrganization } from '@/Api/organizations/organizationRules'
import type {
  AdminInput,
  Organization,
  OrganizationCreateInput,
  OrganizationFields,
  OrganizationStatus,
} from '@/Api/organizations/types'

import type { DbOrganization, DbUser } from '../data/seed'
import { SOATO_UNITS } from '../data/soato'
import { db } from '../db'
import { storeEmployeeDocument } from '../lib/employeeDocument'
import { API, currentUser, problem } from '../lib/http'
import { build, holders } from '../lib/notificationFanout'
import { notify } from '../lib/notify'
import { permissionsOf } from '../lib/rolePermissions'

const BASE = `${API}/organizations`
const READ: Permission[] = ['APPLICATION_READ_ALL', 'EMPLOYEE_APPROVE', 'ORGANIZATION_MANAGE']

async function actor(request: Request, permissions: Permission[]): Promise<DbUser | Response> {
  const user = await currentUser(request)
  if (user instanceof Response) return user
  return permissionsOf(user.roles).some((p) => permissions.includes(p)) ? user : problem(403, 'FORBIDDEN')
}

async function findOrg(id: string): Promise<DbOrganization | Response> {
  const org = (await db.all('organizations')).find((o) => o.id === id && o.type === 'PROJECT_ORG')
  return org ?? problem(404, 'NOT_FOUND')
}

async function saveOrg(org: DbOrganization): Promise<void> {
  const all = await db.all('organizations')
  await db.save(
    'organizations',
    all.some((o) => o.id === org.id) ? all.map((o) => (o.id === org.id ? org : o)) : [...all, org],
  )
}

const adminOf = (orgId: string, users: DbUser[]) =>
  users.find((u) => u.organizationId === orgId && u.roles.includes('ORG_ADMIN') && u.status === 'ACTIVE')

function toOrganization(o: DbOrganization, users: DbUser[], apps: Application[]): Organization {
  const admin = adminOf(o.id, users)
  const blockedBy = o.blockedById ? users.find((u) => u.id === o.blockedById) : undefined
  return {
    id: o.id,
    name: o.name,
    type: o.type,
    tin: o.tin,
    soatoCode: o.soatoCode,
    address: o.address,
    phone: o.phone,
    status: o.status,
    blockReason: o.blockReason,
    blockedAt: o.blockedAt,
    blockedBy: blockedBy ? { id: blockedBy.id, fullName: blockedBy.fullName } : null,
    createdAt: o.createdAt,
    admin: admin
      ? {
          id: admin.id,
          fullName: admin.fullName,
          username: admin.username,
          position: admin.position,
          phone: admin.phone,
          email: admin.email,
        }
      : null,
    employeeCount: users.filter((u) => u.organizationId === o.id && u.status === 'ACTIVE').length,
    applicationCount: apps.filter((a) => a.organization.id === o.id && a.status !== 'DRAFT').length,
  }
}

async function respond(org: DbOrganization, status = 200): Promise<Response> {
  const [users, apps] = await Promise.all([db.all('users'), db.all('applications')])
  return HttpResponse.json(toOrganization(org, users, apps), { status })
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

function orgFields(body: Partial<OrganizationFields>): OrganizationFields {
  return {
    name: str(body.name),
    tin: str(body.tin),
    soatoCode: str(body.soatoCode),
    address: str(body.address),
    phone: str(body.phone),
  }
}

function adminFields(body: Partial<AdminInput>): AdminInput {
  return {
    fullName: str(body.fullName),
    position: str(body.position),
    phone: str(body.phone),
    email: str(body.email).toLowerCase(),
    username: str(body.username).toLowerCase(),
    password: typeof body.password === 'string' ? body.password : '',
  }
}

/** Tashkilot maydonlari, STIR bandligi; `prefix` — admin xatolari formadagi nomi bilan qaytsin */
async function checkOrg(fields: OrganizationFields, selfId: string | null): Promise<Record<string, string[]>> {
  const errors: Record<string, string[]> = Object.fromEntries(
    Object.entries(validateOrganization(fields)).map(([k, v]) => [k, [v]]),
  )
  if (fields.soatoCode && !SOATO_UNITS.some((u) => u.code === fields.soatoCode)) errors.soatoCode = ['UNKNOWN_SOATO']
  if (!errors.tin && (await db.all('organizations')).some((o) => o.tin === fields.tin && o.id !== selfId)) {
    errors.tin = ['TIN_TAKEN']
  }
  return errors
}

async function checkAdmin(admin: AdminInput, prefix: string): Promise<Record<string, string[]>> {
  const errors: Record<string, string[]> = Object.fromEntries(
    Object.entries(validateEmployee(admin, { passwordRequired: true })).map(([k, v]) => [`${prefix}${k}`, [v]]),
  )
  if (!errors[`${prefix}username`] && (await db.all('users')).some((u) => u.username === admin.username)) {
    errors[`${prefix}username`] = ['USERNAME_TAKEN']
  }
  return errors
}

/** Bandlik xatosi bo'lsa 409, aks holda 400 — mijoz kodga qarab umumiy xabarni tanlaydi */
function invalid(errors: Record<string, string[]>): Response {
  const codes = Object.values(errors).flat()
  if (codes.includes('TIN_TAKEN')) return problem(409, 'TIN_TAKEN', undefined, errors)
  if (codes.includes('USERNAME_TAKEN')) return problem(409, 'USERNAME_TAKEN', undefined, errors)
  return problem(400, 'VALIDATION_FAILED', undefined, errors)
}

/** Markaz yaratgan admin darhol faol: tasdiqni Markazning o'zi bergan */
function newAdmin(orgId: string, input: AdminInput, by: DbUser, at: string): DbUser {
  const { password, ...fields } = input
  return {
    id: `u-${crypto.randomUUID()}`,
    ...(fields satisfies EmployeeFields),
    phone: normalizePhone(fields.phone)!,
    password,
    organizationId: orgId,
    roles: ['ORG_ADMIN'],
    status: 'ACTIVE',
    document: null,
    submittedAt: at,
    submittedById: by.id,
    decidedAt: at,
    decidedById: by.id,
    rejectReason: null,
  }
}

/** Yangi admin — xush kelibsiz xabari: xodim qo'shish endi uning vazifasi */
const adminAssigned = (admin: DbUser, org: DbOrganization, at: string) =>
  build([admin], 'ADMIN_ASSIGNED', { kind: 'ORGANIZATION', id: org.id }, { organization: org.name }, at)

async function dropSessions(userIds: string[]): Promise<void> {
  const sessions = await db.all('sessions')
  await db.save(
    'sessions',
    sessions.filter((s) => !userIds.includes(s.userId)),
  )
}

/**
 * Tashkilot bloklanganda jarayondagi arizalar BLOCKED ga o'tadi (oldingi holat eslab qolinadi);
 * blokdan chiqarilganda o'sha holatga qaytadi va bosqich muddati yangidan boshlanadi.
 */
async function setApplicationsBlocked(org: DbOrganization, by: DbUser, block: boolean, comment: string | null) {
  const now = new Date().toISOString()
  const center = (await db.all('organizations')).find((o) => o.id === by.organizationId)
  const apps = await db.all('applications')
  const next = apps.map((a) => {
    if (a.organization.id !== org.id) return a
    const target = block
      ? isBlockable(a.status)
        ? 'BLOCKED'
        : null
      : a.status === 'BLOCKED'
        ? a.statusBeforeBlock
        : null
    if (!target) return a
    const entry: HistoryEntry = {
      id: crypto.randomUUID(),
      at: now,
      action: block ? 'BLOCK' : 'UNBLOCK',
      fromStatus: a.status,
      toStatus: target,
      by: { id: by.id, fullName: by.fullName, organizationName: center?.name ?? '' },
      comment,
    }
    return {
      ...a,
      status: target,
      statusBeforeBlock: block ? a.status : null,
      statusChangedAt: now,
      updatedAt: now,
      history: [...a.history, entry],
    }
  })
  await db.save('applications', next)
}

export const organizationHandlers = [
  http.get(BASE, async ({ request }) => {
    const user = await actor(request, READ)
    if (user instanceof Response) return user
    const url = new URL(request.url)
    const type = url.searchParams.get('type') as OrganizationType | null
    const status = url.searchParams.get('status') as OrganizationStatus | null
    const soato = url.searchParams.get('soatoCode')
    const q = url.searchParams.get('q')?.trim().toLowerCase()
    const [orgs, users, apps] = await Promise.all([db.all('organizations'), db.all('users'), db.all('applications')])
    const rows = orgs
      .filter((o) => !type || o.type === type)
      .filter((o) => !status || o.status === status)
      .filter((o) => !soato || inSoato(o.soatoCode, soato))
      .filter((o) => !q || o.name.toLowerCase().includes(q) || (o.tin ?? '').includes(q))
      .sort((a, b) => a.name.localeCompare(b.name))
    return HttpResponse.json(rows.map((o) => toOrganization(o, users, apps)))
  }),

  http.post(BASE, async ({ request }) => {
    const user = await actor(request, ['ORGANIZATION_MANAGE'])
    if (user instanceof Response) return user
    const body = (await request.json().catch(() => ({}))) as Partial<OrganizationCreateInput>
    const fields = orgFields(body)
    const admin = adminFields(body.admin ?? {})
    const errors = { ...(await checkOrg(fields, null)), ...(await checkAdmin(admin, 'admin.')) }
    if (Object.keys(errors).length) return invalid(errors)
    await delay(400)

    const now = new Date().toISOString()
    const org: DbOrganization = {
      id: `org-${crypto.randomUUID()}`,
      ...fields,
      phone: normalizePhone(fields.phone)!,
      type: 'PROJECT_ORG',
      status: 'ACTIVE',
      blockReason: null,
      blockedAt: null,
      blockedById: null,
      createdAt: now,
    }
    await saveOrg(org)
    const created = newAdmin(org.id, admin, user, now)
    await db.save('users', [...(await db.all('users')), created])
    await notify(adminAssigned(created, org, now))
    return respond(org, 201)
  }),

  http.get(`${BASE}/:id`, async ({ request, params }) => {
    const user = await actor(request, ['ORGANIZATION_MANAGE'])
    if (user instanceof Response) return user
    const org = await findOrg(String(params.id))
    return org instanceof Response ? org : respond(org)
  }),

  http.patch(`${BASE}/:id`, async ({ request, params }) => {
    const user = await actor(request, ['ORGANIZATION_MANAGE'])
    if (user instanceof Response) return user
    const org = await findOrg(String(params.id))
    if (org instanceof Response) return org
    const fields = orgFields((await request.json().catch(() => ({}))) as Partial<OrganizationFields>)
    const errors = await checkOrg(fields, org.id)
    if (Object.keys(errors).length) return invalid(errors)
    await delay(300)

    Object.assign(org, fields, { phone: normalizePhone(fields.phone)! })
    await saveOrg(org)
    // Arizalarda tashkilot nomi nusxa sifatida turadi — u ham yangilansin
    const apps = await db.all('applications')
    await db.save(
      'applications',
      apps.map((a) =>
        a.organization.id === org.id ? { ...a, organization: { ...a.organization, name: org.name } } : a,
      ),
    )
    return respond(org)
  }),

  http.post(`${BASE}/:id/block`, async ({ request, params }) => {
    const user = await actor(request, ['ORGANIZATION_MANAGE'])
    if (user instanceof Response) return user
    const org = await findOrg(String(params.id))
    if (org instanceof Response) return org
    if (!canBlock(org.status)) return problem(409, 'INVALID_TRANSITION')
    const reason = str(((await request.json().catch(() => ({}))) as { reason?: string }).reason)
    if (!reason) return problem(400, 'COMMENT_REQUIRED', undefined, { reason: ['REQUIRED'] })
    await delay(300)

    Object.assign(org, {
      status: 'BLOCKED',
      blockReason: reason.slice(0, 1000),
      blockedAt: new Date().toISOString(),
      blockedById: user.id,
    })
    await saveOrg(org)
    await setApplicationsBlocked(org, user, true, org.blockReason)
    // Tizimdagi xodimlar darhol chiqarib yuboriladi
    await dropSessions((await db.all('users')).filter((u) => u.organizationId === org.id).map((u) => u.id))
    return respond(org)
  }),

  http.post(`${BASE}/:id/unblock`, async ({ request, params }) => {
    const user = await actor(request, ['ORGANIZATION_MANAGE'])
    if (user instanceof Response) return user
    const org = await findOrg(String(params.id))
    if (org instanceof Response) return org
    if (!canUnblock(org.status)) return problem(409, 'INVALID_TRANSITION')
    await delay(300)

    Object.assign(org, { status: 'ACTIVE', blockReason: null, blockedAt: null, blockedById: null })
    await saveOrg(org)
    await setApplicationsBlocked(org, user, false, null)
    await notify(
      build(
        holders(await db.all('users'), 'APPLICATION_READ_OWN', org.id),
        'ORGANIZATION_UNBLOCKED',
        { kind: 'ORGANIZATION', id: org.id },
        { organization: org.name },
        new Date().toISOString(),
      ),
    )
    return respond(org)
  }),

  /** Admin almashtirish: tashkilot xati majburiy; eski admin akkaunti o'chiriladi (DEACTIVATED) */
  http.post(`${BASE}/:id/admin`, async ({ request, params }) => {
    const user = await actor(request, ['ORGANIZATION_MANAGE'])
    if (user instanceof Response) return user
    const org = await findOrg(String(params.id))
    if (org instanceof Response) return org

    const form = await request.formData()
    const get = (k: string) => (typeof form.get(k) === 'string' ? String(form.get(k)) : '')
    const letter = form.get('letter')
    const mode = get('mode')
    const errors: Record<string, string[]> = {}
    if (!(letter instanceof File)) errors.letter = ['REQUIRED']
    else {
      const e = validateEmployeeDocument(letter)
      if (e) errors.letter = [e]
    }

    const users = await db.all('users')
    let next: DbUser | undefined
    if (mode === 'EXISTING') {
      next = users.find((u) => u.id === get('employeeId'))
      const eligible =
        next && next.organizationId === org.id && next.status === 'ACTIVE' && !next.roles.includes('ORG_ADMIN')
      if (!eligible) return problem(400, 'EMPLOYEE_NOT_ELIGIBLE', undefined, { employeeId: ['EMPLOYEE_NOT_ELIGIBLE'] })
    } else if (mode === 'NEW') {
      const input = adminFields({
        fullName: get('fullName'),
        position: get('position'),
        phone: get('phone'),
        email: get('email'),
        username: get('username'),
        password: get('password'),
      })
      Object.assign(errors, await checkAdmin(input, ''))
      next = newAdmin(org.id, input, user, new Date().toISOString())
    } else errors.mode = ['REQUIRED']
    if (Object.keys(errors).length || !next) return invalid(errors)
    await delay(400)

    const now = new Date().toISOString()
    const old = adminOf(org.id, users)
    const promoted: DbUser = {
      ...next,
      roles: ['ORG_ADMIN'],
      document: await storeEmployeeDocument(next.id, letter as File, now),
      decidedAt: now,
      decidedById: user.id,
    }
    const updated = users
      .map((u) =>
        u.id === old?.id ? { ...u, status: 'DEACTIVATED' as const, decidedAt: now, decidedById: user.id } : u,
      )
      .filter((u) => u.id !== promoted.id)
    await db.save('users', [...updated, promoted])
    await notify(adminAssigned(promoted, org, now))
    // Huquqlari o'zgardi — qayta kirsin
    await dropSessions([old?.id, promoted.id].filter((x): x is string => !!x))
    return respond(org)
  }),
]
