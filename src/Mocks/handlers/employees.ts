/**
 * Xodimlarni ro'yxatdan o'tkazish API shartnomasi (Nizomning 19–21-bandlari, rahbar qarori 2026-12-11).
 *
 *   EMPLOYEE_MANAGE (tashkilot admini) — o'z tashkiloti xodimlarini ko'radi, yaratadi, tuzatib qayta yuboradi
 *   EMPLOYEE_APPROVE (Markaz) — loyiha tashkilotlarining barcha xodimlarini ko'radi, tasdiqlaydi / rad etadi
 *
 * Xato kodlari:
 *   404 NOT_FOUND — xodim yo'q yoki foydalanuvchi uni ko'ra olmaydi
 *   403 FORBIDDEN, EMPLOYEE_NOT_EDITABLE
 *   409 USERNAME_TAKEN (errors.username), INVALID_TRANSITION (qaror faqat PENDING uchun)
 *   400 VALIDATION_FAILED (errors: maydon → kodlar), COMMENT_REQUIRED,
 *       FILE_TYPE_NOT_ALLOWED / FILE_TOO_LARGE / FILE_EMPTY (errors.document)
 */
import { delay, http, HttpResponse } from 'msw'

import type { Permission } from '@/Api/auth/types'
import {
  canDecide,
  isEmployeeEditable,
  NEW_EMPLOYEE_ROLE,
  normalizePhone,
  validateEmployee,
  validateEmployeeDocument,
} from '@/Api/employees/employeeRules'
import type {
  Employee,
  EmployeeDecisionInput,
  EmployeeFields,
  EmployeeStats,
  EmployeeStatus,
} from '@/Api/employees/types'
import { EMPLOYEE_STATUSES } from '@/Api/employees/types'

import type { DbOrganization, DbUser } from '../data/seed'
import { db } from '../db'
import { employeeDocBlobId, storeEmployeeDocument } from '../lib/employeeDocument'
import { API, currentUser, problem } from '../lib/http'
import { employeeNotifications } from '../lib/notificationFanout'
import { notify } from '../lib/notify'
import { permissionsOf } from '../lib/rolePermissions'

const BASE = `${API}/employees`

interface Ctx {
  user: DbUser
  permissions: Permission[]
  orgs: DbOrganization[]
}

async function context(request: Request): Promise<Ctx | Response> {
  const user = await currentUser(request)
  if (user instanceof Response) return user
  const permissions = permissionsOf(user.roles)
  if (!permissions.includes('EMPLOYEE_MANAGE') && !permissions.includes('EMPLOYEE_APPROVE')) {
    return problem(403, 'FORBIDDEN')
  }
  return { user, permissions, orgs: await db.all('organizations') }
}

/** Admin — o'z tashkiloti; Markaz — loyiha tashkilotlarining xodimlari (Markaz xodimlari bu oqimda emas) */
function visible(u: DbUser, ctx: Ctx): boolean {
  if (ctx.permissions.includes('EMPLOYEE_APPROVE')) {
    return ctx.orgs.find((o) => o.id === u.organizationId)?.type === 'PROJECT_ORG'
  }
  return u.organizationId === ctx.user.organizationId
}

const managesOrg = (u: DbUser, ctx: Ctx) =>
  ctx.permissions.includes('EMPLOYEE_MANAGE') && u.organizationId === ctx.user.organizationId

function toEmployee(u: DbUser, users: DbUser[], orgs: DbOrganization[]): Employee {
  const person = (id: string | null) => {
    const p = id ? users.find((x) => x.id === id) : undefined
    return p ? { id: p.id, fullName: p.fullName } : null
  }
  const org = orgs.find((o) => o.id === u.organizationId)
  return {
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    position: u.position,
    phone: u.phone,
    email: u.email,
    organization: { id: u.organizationId, name: org?.name ?? '', type: org?.type ?? 'PROJECT_ORG' },
    roles: u.roles,
    status: u.status,
    document: u.document,
    submittedAt: u.submittedAt,
    submittedBy: person(u.submittedById),
    decidedAt: u.decidedAt,
    decidedBy: person(u.decidedById),
    rejectReason: u.rejectReason,
  }
}

async function findVisible(id: string, ctx: Ctx): Promise<DbUser | Response> {
  const user = (await db.all('users')).find((u) => u.id === id)
  return user && visible(user, ctx) ? user : problem(404, 'NOT_FOUND')
}

async function saveUser(user: DbUser): Promise<void> {
  const all = await db.all('users')
  await db.save(
    'users',
    all.some((u) => u.id === user.id) ? all.map((u) => (u.id === user.id ? user : u)) : [...all, user],
  )
}

async function respond(user: DbUser, ctx: Ctx, status = 200): Promise<Response> {
  return HttpResponse.json(toEmployee(user, await db.all('users'), ctx.orgs), { status })
}

interface ParsedForm {
  fields: EmployeeFields
  password: string
  document: File | null
}

async function parseForm(request: Request): Promise<ParsedForm> {
  const form = await request.formData()
  const str = (k: string) => {
    const v = form.get(k)
    return typeof v === 'string' ? v.trim() : ''
  }
  const document = form.get('document')
  return {
    fields: {
      fullName: str('fullName'),
      position: str('position'),
      phone: str('phone'),
      email: str('email').toLowerCase(),
      username: str('username').toLowerCase(),
    },
    password: typeof form.get('password') === 'string' ? String(form.get('password')) : '',
    document: document instanceof File ? document : null,
  }
}

/**
 * Maydonlar, login bandligi va hujjatni tekshiradi. Hujjat yaratishda majburiy —
 * Markaz vakolatni hujjatsiz tasdiqlay olmaydi (Nizomning 20-bandi).
 */
async function validate(input: ParsedForm, existing: DbUser | null): Promise<Response | null> {
  const fieldErrors = validateEmployee({ ...input.fields, password: input.password }, { passwordRequired: !existing })
  const errors: Record<string, string[]> = Object.fromEntries(Object.entries(fieldErrors).map(([k, v]) => [k, [v]]))
  if (input.document) {
    const docError = validateEmployeeDocument(input.document)
    if (docError) errors.document = [docError]
  } else if (!existing?.document) errors.document = ['REQUIRED']
  if (Object.keys(errors).length) return problem(400, 'VALIDATION_FAILED', undefined, errors)

  const taken = (await db.all('users')).some((u) => u.username === input.fields.username && u.id !== existing?.id)
  if (taken) return problem(409, 'USERNAME_TAKEN', undefined, { username: ['USERNAME_TAKEN'] })
  return null
}

/** Ma'lumotni yozadi va Markazga (qayta) yuboradi: oldingi qaror o'chadi, muddat yangidan boshlanadi */
async function applyAndSubmit(user: DbUser, input: ParsedForm, ctx: Ctx): Promise<void> {
  const now = new Date().toISOString()
  Object.assign(user, input.fields, { phone: normalizePhone(input.fields.phone)! })
  if (input.password) user.password = input.password
  if (input.document) {
    user.document = await storeEmployeeDocument(user.id, input.document, now)
  }
  user.status = 'PENDING'
  user.submittedAt = now
  user.submittedById = ctx.user.id
  user.decidedAt = null
  user.decidedById = null
  user.rejectReason = null
}

export const employeeHandlers = [
  http.get(BASE, async ({ request }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    const url = new URL(request.url)
    const status = url.searchParams.get('status') as EmployeeStatus | null
    const q = url.searchParams.get('q')?.trim().toLowerCase()
    const organizationId = url.searchParams.get('organizationId')
    const users = await db.all('users')
    const rows = users
      .filter((u) => visible(u, ctx))
      .filter((u) => !organizationId || u.organizationId === organizationId)
      .filter((u) => !status || u.status === status)
      .filter((u) => !q || [u.fullName, u.username, u.position].some((v) => v.toLowerCase().includes(q)))
      // Kutayotganlar eng eski yuborilgani birinchi (muddat yaqinlashgani), qolganlari — ism bo'yicha
      .sort((a, b) =>
        a.status === 'PENDING' && b.status === 'PENDING'
          ? (a.submittedAt ?? '').localeCompare(b.submittedAt ?? '')
          : a.fullName.localeCompare(b.fullName),
      )
    return HttpResponse.json(rows.map((u) => toEmployee(u, users, ctx.orgs)))
  }),

  // /:id dan oldin turishi shart
  http.get(`${BASE}/stats`, async ({ request }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    const byStatus = Object.fromEntries(EMPLOYEE_STATUSES.map((s) => [s, 0])) as EmployeeStats['byStatus']
    const organizationId = new URL(request.url).searchParams.get('organizationId')
    for (const u of await db.all('users')) {
      if (visible(u, ctx) && (!organizationId || u.organizationId === organizationId)) byStatus[u.status]++
    }
    return HttpResponse.json<EmployeeStats>({ byStatus })
  }),

  http.post(BASE, async ({ request }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    if (!ctx.permissions.includes('EMPLOYEE_MANAGE')) return problem(403, 'FORBIDDEN')
    const input = await parseForm(request)
    const invalid = await validate(input, null)
    if (invalid) return invalid
    await delay(400)

    const user: DbUser = {
      id: `u-${crypto.randomUUID()}`,
      ...input.fields,
      password: input.password,
      organizationId: ctx.user.organizationId,
      // Rolni admin tanlamaydi — yagona rol (rahbar qarori)
      roles: [NEW_EMPLOYEE_ROLE],
      status: 'PENDING',
      document: null,
      submittedAt: null,
      submittedById: null,
      decidedAt: null,
      decidedById: null,
      rejectReason: null,
    }
    await applyAndSubmit(user, input, ctx)
    await saveUser(user)
    await notify(
      employeeNotifications(
        user,
        'EMPLOYEE_SUBMITTED',
        await db.all('users'),
        user.submittedAt!,
        ctx.user.id,
        ctx.orgs.find((o) => o.id === user.organizationId)?.name,
      ),
    )
    return respond(user, ctx, 201)
  }),

  http.put(`${BASE}/:id`, async ({ request, params }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    const user = await findVisible(String(params.id), ctx)
    if (user instanceof Response) return user
    if (!managesOrg(user, ctx)) return problem(403, 'FORBIDDEN')
    if (!isEmployeeEditable(user.status)) return problem(403, 'EMPLOYEE_NOT_EDITABLE')
    const input = await parseForm(request)
    const invalid = await validate(input, user)
    if (invalid) return invalid
    await delay(400)

    await applyAndSubmit(user, input, ctx)
    await saveUser(user)
    await notify(
      employeeNotifications(
        user,
        'EMPLOYEE_SUBMITTED',
        await db.all('users'),
        user.submittedAt!,
        ctx.user.id,
        ctx.orgs.find((o) => o.id === user.organizationId)?.name,
      ),
    )
    // Login/parol o'zgargan bo'lishi mumkin — eski sessiyalar yopiladi
    const sessions = await db.all('sessions')
    await db.save(
      'sessions',
      sessions.filter((s) => s.userId !== user.id),
    )
    return respond(user, ctx)
  }),

  http.post(`${BASE}/:id/decision`, async ({ request, params }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    if (!ctx.permissions.includes('EMPLOYEE_APPROVE')) return problem(403, 'FORBIDDEN')
    const user = await findVisible(String(params.id), ctx)
    if (user instanceof Response) return user
    if (!canDecide(user.status)) return problem(409, 'INVALID_TRANSITION')

    const body = (await request.json().catch(() => ({}))) as Partial<EmployeeDecisionInput>
    const comment = typeof body.comment === 'string' ? body.comment.trim() : ''
    if (body.decision !== 'APPROVE' && body.decision !== 'REJECT') {
      return problem(400, 'VALIDATION_FAILED', undefined, { decision: ['REQUIRED'] })
    }
    if (body.decision === 'REJECT' && !comment) {
      return problem(400, 'COMMENT_REQUIRED', undefined, { comment: ['REQUIRED'] })
    }
    await delay(300)

    user.status = body.decision === 'APPROVE' ? 'ACTIVE' : 'REJECTED'
    user.decidedAt = new Date().toISOString()
    user.decidedById = ctx.user.id
    user.rejectReason = body.decision === 'REJECT' ? comment.slice(0, 1000) : null
    await saveUser(user)
    await notify(
      employeeNotifications(
        user,
        user.status === 'ACTIVE' ? 'EMPLOYEE_APPROVED' : 'EMPLOYEE_REJECTED',
        await db.all('users'),
        user.decidedAt!,
        ctx.user.id,
        ctx.orgs.find((o) => o.id === user.organizationId)?.name,
      ),
    )
    return respond(user, ctx)
  }),

  http.get(`${BASE}/:id/document`, async ({ request, params }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    const user = await findVisible(String(params.id), ctx)
    if (user instanceof Response) return user
    if (!user.document) return problem(404, 'NOT_FOUND')
    // Seed xodimlarning hujjati namunaviy — mazmuni yo'q
    const blob =
      (await db.getBlob(employeeDocBlobId(user.id))) ??
      new Blob([`Namunaviy hujjat: ${user.document.name}\nDemo ma'lumot — haqiqiy buyruq mavjud emas.`], {
        type: 'text/plain',
      })
    return new HttpResponse(blob, {
      headers: {
        'Content-Type': blob.type || user.document.mimeType,
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(user.document.name)}`,
      },
    })
  }),
]
