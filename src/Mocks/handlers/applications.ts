/**
 * Arizalar API shartnomasi. Ko'rish/tahrirlash/o'tish qoidalari interfeys bilan bir xil sof funksiyalardan
 * olinadi (applicationRules, submissionRules, boundaryRules) — server va UI bir-biridan farq qilmasin.
 *
 * Xato kodlari:
 *   404 NOT_FOUND — ariza yo'q yoki foydalanuvchi uni ko'ra olmaydi (borligi ham oshkor qilinmaydi)
 *   403 FORBIDDEN / APPLICATION_NOT_EDITABLE
 *   409 INVALID_TRANSITION / APPLICATION_NOT_DELETABLE
 *   400 VALIDATION_FAILED (errors: maydon → kodlar), COMMENT_REQUIRED, SUBMIT_INCOMPLETE (errors.missing),
 *       REASON_REQUIRED (Markaz qaytarishida Nizomning 29-bandi bo'yicha sabab tanlanmagan)
 *   400 FILE_TYPE_NOT_ALLOWED / FILE_TOO_LARGE / FILE_EMPTY
 */
import { delay, http, HttpResponse } from 'msw'

import {
  canEdit,
  canPerform,
  canView,
  isCommentRequired,
  isReasonRequired,
  nextStatus,
} from '@/Api/applications/applicationRules'
import { boundaryAreaHa, normalizeBoundary } from '@/Api/applications/boundaryRules'
import { currentDeadline } from '@/Api/applications/deadlineRules'
import { isFutureDate, missingForSubmit, validateFile } from '@/Api/applications/submissionRules'
import type {
  Application,
  ApplicationAction,
  ApplicationDraftInput,
  ApplicationFile,
  ApplicationListItem,
  ApplicationStats,
  ApplicationStatus,
  FileKind,
  HistoryEntry,
  Page,
  ReturnReason,
} from '@/Api/applications/types'
import { APPLICATION_ACTIONS, APPLICATION_STATUSES, FILE_KINDS, RETURN_REASONS } from '@/Api/applications/types'
import type { Access } from '@/Api/auth/types'

import { DOCUMENT_TYPES } from '../data/documentTypes'
import type { DbUser } from '../data/seed'
import { SOATO_UNITS } from '../data/soato'
import { db } from '../db'
import { nextApplicationNumber } from '../lib/applicationNumber'
import { nextDocumentId } from '../lib/documentId'
import { API, currentUser, problem } from '../lib/http'
import { applicationEventNotifications } from '../lib/notificationFanout'
import { notify } from '../lib/notify'
import { permissionsOf } from '../lib/rolePermissions'

const BASE = `${API}/applications`

interface Ctx {
  user: DbUser
  access: Access
  orgName: string
}

async function context(request: Request): Promise<Ctx | Response> {
  const user = await currentUser(request)
  if (user instanceof Response) return user
  const org = (await db.all('organizations')).find((o) => o.id === user.organizationId)
  return { user, access: { roles: user.roles, permissions: permissionsOf(user.roles) }, orgName: org?.name ?? '' }
}

const visible = (app: Application, ctx: Ctx) =>
  canView({ status: app.status, organizationId: app.organization.id }, ctx.user.organizationId, ctx.access)
const editable = (app: Application, ctx: Ctx) =>
  canEdit({ status: app.status, organizationId: app.organization.id }, ctx.user.organizationId, ctx.access)

async function findVisible(id: string, ctx: Ctx): Promise<Application | Response> {
  const app = (await db.all('applications')).find((a) => a.id === id)
  return app && visible(app, ctx) ? app : problem(404, 'NOT_FOUND')
}

async function saveApp(app: Application): Promise<void> {
  const all = await db.all('applications')
  await db.save(
    'applications',
    all.some((a) => a.id === app.id) ? all.map((a) => (a.id === app.id ? app : a)) : [...all, app],
  )
}

// eslint ignoreRestSiblings: ataylab tashlab yuborilgan maydonlar
const toListItem = ({ history, files, boundary, ...rest }: Application): ApplicationListItem => rest

/**
 * Qoralama maydonlarini tekshiradi va qo'llaydi. Bo'sh qiymat ruxsat (qoralama),
 * lekin berilgan qiymat to'g'ri bo'lishi kerak.
 */
function applyDraftInput(app: Application, input: ApplicationDraftInput): Record<string, string[]> | null {
  const errors: Record<string, string[]> = {}
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

  if (input.documentName !== undefined) app.documentName = str(input.documentName).slice(0, 500)
  if (input.decisionNumber !== undefined) app.decisionNumber = str(input.decisionNumber).slice(0, 50)
  if (input.documentTypeCode !== undefined) {
    const code = str(input.documentTypeCode)
    if (code && !DOCUMENT_TYPES.some((d) => d.code === code)) errors.documentTypeCode = ['UNKNOWN_DOCUMENT_TYPE']
    else app.documentTypeCode = code
  }
  if (input.soatoCode !== undefined) {
    const code = str(input.soatoCode)
    if (code && !SOATO_UNITS.some((u) => u.code === code)) errors.soatoCode = ['UNKNOWN_SOATO']
    else app.soatoCode = code
  }
  if (input.approvedAt !== undefined) {
    const date = str(input.approvedAt)
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.approvedAt = ['INVALID_DATE']
    else if (date && isFutureDate(date)) errors.approvedAt = ['FUTURE_DATE']
    else app.approvedAt = date
  }
  if (input.boundary !== undefined) {
    if (input.boundary === null) {
      app.boundary = null
      app.boundaryAreaHa = null
    } else {
      const result = normalizeBoundary(input.boundary)
      if (!result.ok) errors.boundary = [result.error]
      else {
        app.boundary = result.geometry
        app.boundaryAreaHa = boundaryAreaHa(result.geometry)
      }
    }
  }
  return Object.keys(errors).length ? errors : null
}

function historyEntry(
  ctx: Ctx,
  action: HistoryEntry['action'],
  from: ApplicationStatus | null,
  to: ApplicationStatus,
  comment: string | null,
  reasons?: ReturnReason[],
): HistoryEntry {
  return {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    action,
    fromStatus: from,
    toStatus: to,
    by: { id: ctx.user.id, fullName: ctx.user.fullName, organizationName: ctx.orgName },
    comment,
    ...(reasons?.length ? { reasons } : {}),
  }
}

export const applicationHandlers = [
  http.get(BASE, async ({ request }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    await delay(250)
    const url = new URL(request.url)
    const q = url.searchParams.get('q')?.trim().toLowerCase() ?? ''
    const status = url.searchParams.get('status') as ApplicationStatus | null
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1)
    const size = Math.min(100, Math.max(1, Number(url.searchParams.get('size')) || 10))
    // Navbatda eng uzoq kutayotgan tepada — muddati birinchi tugaydigan ariza birinchi ko'rilsin
    const waiting = url.searchParams.get('sort') === 'waiting'

    const rows = (await db.all('applications'))
      .filter((a) => visible(a, ctx))
      .filter((a) => !status || !APPLICATION_STATUSES.includes(status) || a.status === status)
      .filter(
        (a) =>
          !q ||
          a.number.toLowerCase().includes(q) ||
          a.documentName.toLowerCase().includes(q) ||
          a.decisionNumber.toLowerCase().includes(q) ||
          (a.documentId?.toLowerCase().includes(q) ?? false),
      )
      .sort((a, b) =>
        waiting ? a.statusChangedAt.localeCompare(b.statusChangedAt) : b.updatedAt.localeCompare(a.updatedAt),
      )

    return HttpResponse.json<Page<ApplicationListItem>>({
      items: rows.slice((page - 1) * size, page * size).map(toListItem),
      total: rows.length,
      page,
      size,
    })
  }),

  // /:id dan oldin turishi shart — aks holda "stats" ariza ID'si deb tushuniladi
  http.get(`${BASE}/stats`, async ({ request }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    await delay(150)
    const zero = () => Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, 0])) as Record<ApplicationStatus, number>
    const stats: ApplicationStats = { byStatus: zero(), overdueByStatus: zero() }
    for (const a of (await db.all('applications')).filter((x) => visible(x, ctx))) {
      stats.byStatus[a.status]++
      if ((currentDeadline(a)?.daysLeft ?? 0) < 0) stats.overdueByStatus[a.status]++
    }
    return HttpResponse.json(stats)
  }),

  http.post(BASE, async ({ request }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    if (!ctx.access.permissions.includes('APPLICATION_CREATE')) return problem(403, 'FORBIDDEN')

    const input = (await request.json().catch(() => ({}))) as ApplicationDraftInput
    const all = await db.all('applications')
    const now = new Date().toISOString()
    const org = (await db.all('organizations')).find((o) => o.id === ctx.user.organizationId)!
    const app: Application = {
      id: crypto.randomUUID(),
      number: nextApplicationNumber(
        all.map((a) => a.number),
        new Date().getFullYear(),
      ),
      status: 'DRAFT',
      organization: { id: org.id, name: org.name, type: org.type },
      createdBy: { id: ctx.user.id, fullName: ctx.user.fullName },
      documentName: '',
      documentTypeCode: '',
      soatoCode: '',
      approvedAt: '',
      decisionNumber: '',
      boundary: null,
      boundaryAreaHa: null,
      files: [],
      documentId: null,
      createdAt: now,
      updatedAt: now,
      statusChangedAt: now,
      statusBeforeBlock: null,
      history: [],
    }
    const errors = applyDraftInput(app, input)
    if (errors) return problem(400, 'VALIDATION_FAILED', undefined, errors)
    app.history.push(historyEntry(ctx, 'CREATE', null, 'DRAFT', null))
    await saveApp(app)
    return HttpResponse.json(app, { status: 201 })
  }),

  http.get(`${BASE}/:id`, async ({ request, params }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    await delay(200)
    const app = await findVisible(String(params.id), ctx)
    return app instanceof Response ? app : HttpResponse.json(app)
  }),

  http.patch(`${BASE}/:id`, async ({ request, params }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    const app = await findVisible(String(params.id), ctx)
    if (app instanceof Response) return app
    if (!editable(app, ctx)) return problem(403, 'APPLICATION_NOT_EDITABLE')

    const input = (await request.json().catch(() => ({}))) as ApplicationDraftInput
    const errors = applyDraftInput(app, input)
    if (errors) return problem(400, 'VALIDATION_FAILED', undefined, errors)
    app.updatedAt = new Date().toISOString()
    await saveApp(app)
    return HttpResponse.json(app)
  }),

  http.delete(`${BASE}/:id`, async ({ request, params }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    const app = await findVisible(String(params.id), ctx)
    if (app instanceof Response) return app
    // Yuborilgan ariza tarixi saqlanadi — faqat hech qachon yuborilmagan qoralama o'chiriladi
    if (app.status !== 'DRAFT' || !editable(app, ctx)) return problem(409, 'APPLICATION_NOT_DELETABLE')
    await Promise.all(app.files.map((f) => db.deleteBlob(f.id)))
    await db.save(
      'applications',
      (await db.all('applications')).filter((a) => a.id !== app.id),
    )
    return new HttpResponse(null, { status: 204 })
  }),

  http.post(`${BASE}/:id/files`, async ({ request, params }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    const app = await findVisible(String(params.id), ctx)
    if (app instanceof Response) return app
    if (!editable(app, ctx)) return problem(403, 'APPLICATION_NOT_EDITABLE')

    const form = await request.formData()
    const kind = form.get('kind') as FileKind
    const file = form.get('file')
    if (!FILE_KINDS.includes(kind) || !(file instanceof File)) {
      return problem(400, 'VALIDATION_FAILED', undefined, { file: ['REQUIRED'] })
    }
    const error = validateFile(kind, file)
    if (error) return problem(400, error)
    await delay(500)

    // Har bir turdan bitta fayl: yangisi eskisining o'rnini oladi
    const old = app.files.find((f) => f.kind === kind)
    if (old) await db.deleteBlob(old.id)
    const meta: ApplicationFile = {
      id: crypto.randomUUID(),
      kind,
      name: file.name,
      size: file.size,
      mimeType: file.type || 'application/octet-stream',
      uploadedAt: new Date().toISOString(),
    }
    await db.putBlob(meta.id, file)
    app.files = [...app.files.filter((f) => f.kind !== kind), meta]
    app.updatedAt = meta.uploadedAt
    await saveApp(app)
    return HttpResponse.json(meta, { status: 201 })
  }),

  http.delete(`${BASE}/:id/files/:fileId`, async ({ request, params }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    const app = await findVisible(String(params.id), ctx)
    if (app instanceof Response) return app
    if (!editable(app, ctx)) return problem(403, 'APPLICATION_NOT_EDITABLE')
    if (!app.files.some((f) => f.id === params.fileId)) return problem(404, 'NOT_FOUND')
    await db.deleteBlob(String(params.fileId))
    app.files = app.files.filter((f) => f.id !== params.fileId)
    app.updatedAt = new Date().toISOString()
    await saveApp(app)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get(`${BASE}/:id/files/:fileId`, async ({ request, params }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    const app = await findVisible(String(params.id), ctx)
    if (app instanceof Response) return app
    const meta = app.files.find((f) => f.id === params.fileId)
    if (!meta) return problem(404, 'NOT_FOUND')
    // Seed arizalarning fayllari namunaviy — mazmuni yo'q, o'rniga izoh qaytariladi
    const blob =
      (await db.getBlob(meta.id)) ??
      new Blob([`Namunaviy fayl: ${meta.name}\nDemo ma'lumot — haqiqiy hujjat mavjud emas.`], { type: 'text/plain' })
    return new HttpResponse(blob, {
      headers: {
        'Content-Type': blob.type || meta.mimeType,
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(meta.name)}`,
      },
    })
  }),

  http.post(`${BASE}/:id/actions`, async ({ request, params }) => {
    const ctx = await context(request)
    if (ctx instanceof Response) return ctx
    const app = await findVisible(String(params.id), ctx)
    if (app instanceof Response) return app

    const { action, comment, reasons } = (await request.json().catch(() => ({}))) as {
      action?: ApplicationAction
      comment?: string
      reasons?: unknown
    }
    if (!action || !APPLICATION_ACTIONS.includes(action)) {
      return problem(400, 'VALIDATION_FAILED', undefined, { action: ['REQUIRED'] })
    }
    const to = nextStatus(app.status, action)
    if (!to) return problem(409, 'INVALID_TRANSITION')
    if (!canPerform(app.status, action, ctx.access)) return problem(403, 'FORBIDDEN')
    // Tashkilot faqat o'z arizasini yuboradi
    if (action === 'SUBMIT' && !editable(app, ctx)) return problem(403, 'FORBIDDEN')

    const text = comment?.trim() || null
    if (isCommentRequired(action) && !text) return problem(400, 'COMMENT_REQUIRED')
    const reasonList = Array.isArray(reasons) ? RETURN_REASONS.filter((r) => reasons.includes(r)) : []
    if (isReasonRequired(action) && !reasonList.length) {
      return problem(400, 'REASON_REQUIRED', undefined, { reasons: ['REQUIRED'] })
    }
    if (action === 'SUBMIT') {
      const missing = missingForSubmit(app)
      if (missing.length) return problem(400, 'SUBMIT_INCOMPLETE', undefined, { missing })
    }
    await delay(400)

    // ID Markaz arizani qabul qilganda beriladi (rahbar qarori). Ariza keyin qaytarilib,
    // yana qabul qilinsa, avval berilgan ID saqlanadi.
    if (action === 'ACCEPT' && !app.documentId) {
      const ids = (await db.all('applications')).flatMap((a) => (a.documentId ? [a.documentId] : []))
      app.documentId = nextDocumentId(ids, app.documentTypeCode, app.soatoCode, new Date().getFullYear())
    }
    const entry = historyEntry(ctx, action, app.status, to, text, isReasonRequired(action) ? reasonList : undefined)
    app.history.push(entry)
    app.status = to
    app.statusChangedAt = entry.at
    app.updatedAt = entry.at
    await saveApp(app)
    await notify(applicationEventNotifications(app, entry, await db.all('users')))
    return HttpResponse.json(app)
  }),
]
