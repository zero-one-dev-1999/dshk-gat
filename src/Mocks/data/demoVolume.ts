/**
 * Bosh sahifa diagrammalari uchun demo hajm: 2026-yil iyulidan (PQ–252 qarori) dekabrgacha bo'lgan
 * ~180 ta ariza tarixi, 6 ta qo'shimcha tashkilot va ularning adminlari.
 *
 * Generator deterministik (bir xil urug' — bir xil natija): testlar va demo har safar bir xil ma'lumot ko'radi.
 * Arizalar PUBLISHED, tashkilotga qaytarilgan (RETURNED) yoki GIS tekshiruvida (IN_GIS) bo'ladi. Markaz navbatlari
 * (SUBMITTED, GIS_RETURNED, APPROVED) faqat qo'lda yozilgan arizalarda (seedApplications.ts): ular demo
 * ssenariylari va testlar uchun aniq tarkibda bo'lishi kerak.
 *
 * Hujjat nomlari va hududlar namunaviy, haqiqiy hujjatlar emas.
 */
import { boundaryAreaHa } from '@/Api/applications/boundaryRules'
import type { Application, ApplicationStatus, HistoryEntry, ReturnReason } from '@/Api/applications/types'

import { formatDocumentId, parseDocumentId } from '../lib/documentId'
import { CENTER_ORG_ID, DEMO_ORG_ID, SEED_ORGANIZATIONS, type DbOrganization, type DbUser } from './seed'
import { ALL_FILES, files, hexagon, SEED_APPLICATIONS } from './seedApplications'

/** mulberry32 — kichik, tez va deterministik PRNG */
function prng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rnd = prng(20260707)
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1))
const pick = <T>(items: readonly T[]) => items[Math.floor(rnd() * items.length)]
function weighted<T>(items: readonly (readonly [T, number])[]): T {
  const total = items.reduce((s, [, w]) => s + w, 0)
  let r = rnd() * total
  for (const [item, w] of items) {
    r -= w
    if (r < 0) return item
  }
  return items[items.length - 1][0]
}

// --- Vaqt: UTC'da, dam olish kunlarini (shanba-yakshanba) o'tkazib -----------------------------------------

const DAY = 86_400_000
const isWeekend = (t: number) => [0, 6].includes(new Date(t).getUTCDay())
const toWorkday = (t: number) => {
  let d = t
  while (isWeekend(d)) d += DAY
  return d
}
function addWorkDays(t: number, n: number): number {
  let d = t
  for (let left = n; left > 0;) {
    d += DAY
    if (!isWeekend(d)) left--
  }
  return d
}
/** Kun ichidagi ish vaqti (Toshkent 09:00–18:00 ≈ UTC 04:00–13:00) */
function atWorkHour(t: number): number {
  const d = new Date(t)
  d.setUTCHours(int(4, 12), int(0, 59), 0, 0)
  return d.getTime()
}
const iso = (t: number) => new Date(t).toISOString().replace('.000Z', 'Z')

const WINDOW_START = Date.UTC(2026, 6, 20)
const WINDOW_END = Date.UTC(2026, 11, 4)
/** "Bugun" — oxirgi qadam shu kundan oshmaydi (qo'lda yozilgan arizalar 10.12 gacha) */
const CUTOFF = Date.UTC(2026, 11, 9)
const SCENARIO_CUTOFF = Date.UTC(2026, 10, 24)
/** PQ–252 (07.07.2026) dan oldin tizimda ariza bo'lmagan */
const EARLIEST = Date.UTC(2026, 6, 13)

// --- Hududlar ------------------------------------------------------------------------------------------------

interface Place {
  name: string
  soato?: string
}
interface Region {
  name: string
  lon: number
  lat: number
  places: Place[]
}

const REGIONS: Record<string, Region> = {
  '1703': {
    name: 'Andijon viloyati',
    lon: 72.34,
    lat: 40.78,
    places: [{ name: 'Andijon shahri' }, { name: 'Asaka shahri' }, { name: 'Xonobod shahri' }],
  },
  '1706': {
    name: 'Buxoro viloyati',
    lon: 64.42,
    lat: 39.77,
    places: [{ name: 'Buxoro shahri', soato: '1706401' }, { name: 'Kogon shahri' }, { name: "G'ijduvon shahri" }],
  },
  '1708': { name: 'Jizzax viloyati', lon: 67.84, lat: 40.12, places: [{ name: 'Jizzax shahri' }] },
  '1710': {
    name: 'Qashqadaryo viloyati',
    lon: 65.79,
    lat: 38.86,
    places: [{ name: 'Qarshi shahri' }, { name: 'Shahrisabz shahri' }, { name: 'Kitob shahri' }],
  },
  '1712': { name: 'Navoiy viloyati', lon: 65.38, lat: 40.1, places: [{ name: 'Navoiy shahri' }] },
  '1714': {
    name: 'Namangan viloyati',
    lon: 71.67,
    lat: 41.0,
    places: [{ name: 'Namangan shahri' }, { name: 'Chust shahri' }],
  },
  '1718': {
    name: 'Samarqand viloyati',
    lon: 66.96,
    lat: 39.65,
    places: [{ name: 'Samarqand shahri', soato: '1718401' }, { name: "Kattaqo'rg'on shahri" }],
  },
  '1722': {
    name: 'Surxondaryo viloyati',
    lon: 67.28,
    lat: 37.22,
    places: [{ name: 'Termiz shahri' }, { name: 'Denov shahri' }],
  },
  '1724': { name: 'Sirdaryo viloyati', lon: 68.78, lat: 40.49, places: [{ name: 'Guliston shahri' }] },
  '1726': {
    name: 'Toshkent shahri',
    lon: 69.27,
    lat: 41.31,
    places: [
      { name: 'Chilonzor tumani', soato: '1726290' },
      { name: 'Yashnobod tumani', soato: '1726277' },
      { name: "Mirzo Ulug'bek tumani", soato: '1726269' },
      { name: 'Yakkasaroy tumani', soato: '1726287' },
    ],
  },
  '1727': {
    name: 'Toshkent viloyati',
    lon: 69.6,
    lat: 41.2,
    places: [{ name: 'Nurafshon shahri', soato: '1727401' }, { name: 'Chirchiq shahri' }, { name: 'Angren shahri' }],
  },
  '1730': {
    name: "Farg'ona viloyati",
    lon: 71.78,
    lat: 40.38,
    places: [{ name: "Farg'ona shahri", soato: '1730401' }, { name: "Marg'ilon shahri" }, { name: "Qo'qon shahri" }],
  },
  '1733': {
    name: 'Xorazm viloyati',
    lon: 60.63,
    lat: 41.55,
    places: [{ name: 'Urganch shahri', soato: '1733401' }, { name: 'Xiva shahri' }],
  },
  '1735': {
    name: "Qoraqalpog'iston Respublikasi",
    lon: 59.61,
    lat: 42.46,
    places: [{ name: 'Nukus shahri', soato: '1735401' }, { name: "To'rtko'l shahri" }],
  },
}

const NEIGHBOURHOODS = ['"Navbahor"', '"Bog\'ishamol"', '"Yangi hayot"', '"Ko\'kterak"', '"Istiqlol"', '"Gulzor"']

// --- Tashkilotlar va ularning adminlari ------------------------------------------------------------------------

interface GenOrg {
  key: string
  name: string
  region: string
  admin: string
}

const GEN_ORGS: GenOrg[] = [
  { key: 'andijonloyiha', name: '"Andijonloyiha" MChJ', region: '1703', admin: "Ulug'bek Ismoilov" },
  { key: 'qashqadaryoloyiha', name: '"Qashqadaryoloyiha" DUK', region: '1710', admin: 'Feruza Normatova' },
  { key: 'namanganshahar', name: '"Namanganshaharloyiha" MChJ', region: '1714', admin: 'Davron Sobirov' },
  { key: 'janubloyiha', name: '"Janubloyiha" MChJ', region: '1722', admin: 'Sherzod Qurbonov' },
  { key: 'orolbuyi', name: '"Orolbo\'yi loyiha" DUK', region: '1735', admin: 'Gulnora Embergenova' },
  { key: 'poytaxtloyiha', name: '"Poytaxt atrofi loyiha" MChJ', region: '1727', admin: 'Nodir Xasanov' },
]

const orgId = (key: string) => `org-${key}`

export const GENERATED_ORGANIZATIONS: DbOrganization[] = GEN_ORGS.map((o, i) => ({
  id: orgId(o.key),
  name: `${o.name} (namunaviy)`,
  type: 'PROJECT_ORG',
  tin: `30000001${i}`,
  soatoCode: o.region,
  address: `${REGIONS[o.region].places[0].name}`,
  phone: `+9987100000${10 + i}`,
  status: 'ACTIVE',
  blockReason: null,
  blockedAt: null,
  blockedById: null,
  createdAt: iso(Date.UTC(2026, 6, 8 + i, 6)),
}))

/** Login sahifasidagi demo ro'yxatga kirmaydi — faqat hajm uchun */
export const GENERATED_USERS: DbUser[] = GEN_ORGS.map((o, i) => ({
  id: `u-${o.key}`,
  username: o.key,
  password: 'Demo@2026',
  fullName: o.admin,
  position: "Mas'ul xodim",
  phone: `+9989000000${10 + i}`,
  email: `info@${o.key}.uz`,
  organizationId: orgId(o.key),
  roles: ['ORG_ADMIN'],
  status: 'ACTIVE',
  document: null,
  submittedAt: null,
  submittedById: null,
  decidedAt: null,
  decidedById: null,
  rejectReason: null,
}))

// --- Ariza tarixlari ---------------------------------------------------------------------------------------------

interface Author {
  orgId: string
  region: string
  userId: string
  userName: string
  orgName: string
  /**
   * Qo'lda yozilgan demo ssenariylari tashkiloti (seed.ts). Ularning generatsiya qilingan arizalari 24.11 gacha
   * yakunlanadi: ro'yxatda ssenariy arizalari (qaytarilgan, qoralama) tepada qolsin. Jarayonda qolgan va
   * tashkilotda turib qolgan arizalar faqat qo'shimcha tashkilotlarda (bloklangan tashkilotniki BLOCKED bo'lishi kerak edi).
   */
  scenario: boolean
}

const orgNameOf = (id: string) => [...SEED_ORGANIZATIONS, ...GENERATED_ORGANIZATIONS].find((o) => o.id === id)!.name

const AUTHORS: [Author, number][] = [
  [
    {
      orgId: DEMO_ORG_ID,
      region: '1726',
      userId: 'u-tashkilot',
      userName: 'Bobur Alimov',
      orgName: orgNameOf(DEMO_ORG_ID),
      scenario: true,
    },
    5,
  ],
  [
    {
      orgId: 'org-hududloyiha',
      region: '1706',
      userId: 'u-hudud',
      userName: 'Sardor Tursunov',
      orgName: orgNameOf('org-hududloyiha'),
      scenario: true,
    },
    4,
  ],
  [
    {
      orgId: 'org-qurilish',
      region: '1718',
      userId: 'u-qurilish',
      userName: 'Otabek Xolmatov',
      orgName: orgNameOf('org-qurilish'),
      scenario: true,
    },
    3,
  ],
  ...GEN_ORGS.map(
    (o, i) =>
      [
        {
          orgId: orgId(o.key),
          region: o.region,
          userId: `u-${o.key}`,
          userName: o.admin,
          orgName: orgNameOf(orgId(o.key)),
          scenario: false,
        },
        [4, 3, 3, 2, 2, 4][i],
      ] as [Author, number],
  ),
]

const CENTER_NAME = orgNameOf(CENTER_ORG_ID)
const MARKAZ = { id: 'u-markaz', fullName: 'Dilnoza Ergasheva', organizationName: CENTER_NAME }
const GIS = { id: 'u-gis', fullName: 'Jasur Nazarov', organizationName: CENTER_NAME }

/** 3-ilova, 4-band turlari; Bosh sxema (БСХ) respublika darajasida — demo hajmga kirmaydi */
const DOC_TYPES = [
  ['БРЛ', 34],
  ['БР', 28],
  ['МР', 16],
  ['ТРЛ', 12],
  ['ҲРС', 6],
] as const

const BOUNDARY_SIZE: Record<string, number> = { БРЛ: 0.006, БР: 0.03, МР: 0.01, ТРЛ: 0.08, ҲРС: 0.3 }

function documentFor(type: string, regionCode: string): { name: string; soato: string } {
  const region = REGIONS[regionCode]
  const place = pick(region.places)
  const soato = place.soato ?? regionCode
  switch (type) {
    case 'БР':
      return { name: `${place.name} bosh rejasi`, soato }
    case 'БРЛ':
      return {
        name: `${place.name} ${pick(NEIGHBOURHOODS)} mahallasi hududining batafsil rejalashtirish loyihasi`,
        soato,
      }
    case 'МР':
      return { name: `${place.name} ${pick(NEIGHBOURHOODS)} hududi master rejasi`, soato }
    case 'ТРЛ':
      return { name: `${place.name.replace(/ shahri$/, ' tumani')} hududini rejalashtirish loyihasi`, soato }
    default:
      return { name: `${region.name} hududini rejalashtirish sxemasi`, soato: regionCode }
  }
}

const RETURN_TEXT: Record<ReturnReason, string> = {
  INCOMPLETE: "Tushuntirish xatida texnik-iqtisodiy ko'rsatkichlar bo'limi yo'q. To'liq nusxasini yuklang.",
  MISMATCH: 'Arizadagi qaror raqami va sanasi tasdiqlovchi hujjatdagidan farq qiladi.',
  NOT_COMPLIANT: 'Asosiy chizma talab qilingan masshtabda emas, shartli belgilar 2-ilovaga mos kelmaydi.',
  NO_APPROVAL_DOCUMENT: 'Tasdiqlash qarorining imzolangan nusxasi ilova qilinmagan.',
}

const GIS_FINDINGS = [
  "Chegara ma'muriy chegaradan chiqib ketgan. Tashkilotdan aniqlashtirish kerak.",
  'Fayldagi chegara asosiy chizmadagi chegara bilan mos kelmaydi.',
  "Ko'pburchakda o'z-o'zini kesish bor, maydonni hisoblab bo'lmaydi.",
]

function returnReasons(): ReturnReason[] {
  const first = weighted<ReturnReason>([
    ['INCOMPLETE', 35],
    ['MISMATCH', 30],
    ['NOT_COMPLIANT', 25],
    ['NO_APPROVAL_DOCUMENT', 10],
  ])
  if (rnd() > 0.25) return [first]
  const second = pick((['INCOMPLETE', 'MISMATCH', 'NOT_COMPLIANT'] as const).filter((r) => r !== first))
  return [first, second]
}

/** Bosqich davomiyligi (ish kunida): ko'pchiligi me'yorda, bir qismi kechikadi — diagrammada farq ko'rinsin */
const reviewDays = () => (rnd() < 0.82 ? int(1, 3) : int(4, 6)) // Markaz: 3 ish kuni
const spatialDays = () => (rnd() < 0.8 ? int(2, 5) : int(6, 9)) // fazoviy tekshiruv: 5 ish kuni
const publishDays = () => (rnd() < 0.85 ? int(0, 1) : int(2, 3)) // yuklash: 1 ish kuni
const fixDays = () => int(2, 7) // tashkilot tuzatishi: Nizomda muddat yo'q

type Raw = { action: HistoryEntry['action']; to: ApplicationStatus; t: number; org: boolean; by?: 'gis' }
type RawStep = Raw & { comment: string | null; reasons?: ReturnReason[] }

interface Draft {
  author: Author
  type: string
  soato: string
  name: string
  approved: number
  steps: RawStep[]
  stalled: boolean
  /** Bugun ham jarayonda (GIS tekshiruvida yoki tashkilotda) */
  open: boolean
}

function simulate(author: Author): Draft {
  const type = weighted(DOC_TYPES)
  const region = rnd() < 0.75 ? author.region : pick(Object.keys(REGIONS))
  const doc = documentFor(type, region)
  // Kvadrat ildiz — vaqt o'tgan sari arizalar ko'payadi (tizimga ulanganlar ortib boradi)
  const approved = toWorkday(WINDOW_START + Math.sqrt(rnd()) * (WINDOW_END - WINDOW_START))
  const created = addWorkDays(approved, int(1, 5))
  // Nizom 26-band: tasdiqlangandan keyin 10 ish kuni ichida; bir qismi kechikadi
  const submitted = addWorkDays(created, rnd() < 0.85 ? int(0, 3) : int(6, 10))
  const stalled = !author.scenario && rnd() < 0.12

  const steps: RawStep[] = [
    { action: 'CREATE', to: 'DRAFT', t: created, org: true, comment: null },
    { action: 'SUBMIT', to: 'SUBMITTED', t: submitted, org: true, comment: null },
  ]
  let status = 'SUBMITTED' as ApplicationStatus
  let t = submitted
  let returns = 0
  let gisReturns = 0
  const push = (s: RawStep) => {
    steps.push(s)
    t = s.t
    status = s.to
  }

  for (let guard = 0; guard < 12 && status !== 'PUBLISHED'; guard++) {
    if (status === 'SUBMITTED' || status === 'GIS_RETURNED') {
      const fromGis = status === 'GIS_RETURNED'
      const at = addWorkDays(t, fromGis ? int(1, 3) : reviewDays())
      const back = fromGis ? rnd() < 0.3 : (stalled && returns === 0) || rnd() < [0.22, 0.1, 0][Math.min(returns, 2)]
      if (back) {
        const reasons: ReturnReason[] = fromGis ? ['MISMATCH'] : returnReasons()
        push({
          action: 'RETURN',
          to: 'RETURNED',
          t: at,
          org: false,
          comment: fromGis ? `GIS aniqlagan nomuvofiqlik: ${pick(GIS_FINDINGS)}` : RETURN_TEXT[reasons[0]],
          reasons,
        })
        returns++
        if (stalled) break
        push({ action: 'SUBMIT', to: 'SUBMITTED', t: addWorkDays(t, fixDays()), org: true, comment: null })
      } else {
        push({ action: 'ACCEPT', to: 'IN_GIS', t: at, org: false, comment: null })
      }
    } else if (status === 'IN_GIS') {
      const at = addWorkDays(t, spatialDays())
      if (rnd() < [0.12, 0.05][Math.min(gisReturns, 1)]) {
        gisReturns++
        push({ action: 'GIS_RETURN', to: 'GIS_RETURNED', t: at, org: false, by: 'gis', comment: pick(GIS_FINDINGS) })
      } else {
        push({ action: 'GIS_APPROVE', to: 'APPROVED', t: at, org: false, by: 'gis', comment: null })
      }
    } else if (status === 'APPROVED') {
      push({ action: 'PUBLISH', to: 'PUBLISHED', t: addWorkDays(t, publishDays()), org: false, comment: null })
    }
  }

  // Tarix bugundan oshib ketsa: GIS tekshiruvida yoki tashkilotga qaytarilgan holda to'xtaydi (jarayondagi ariza).
  // Markaz navbatlarida (SUBMITTED, GIS_RETURNED, APPROVED) to'xtatilmaydi — ular qo'lda yozilgan demo
  // ssenariylari uchun; bunday tarix to'liq haftalarga orqaga suriladi (hafta kunlari saqlanadi).
  let kept = 0
  const until = author.scenario ? SCENARIO_CUTOFF : CUTOFF
  while (kept + 1 < steps.length && steps[kept + 1].t <= until) kept++
  const tail = steps[kept].to
  const open = !author.scenario && kept >= 1 && kept < steps.length - 1 && (tail === 'IN_GIS' || tail === 'RETURNED')
  const finalSteps = open ? steps.slice(0, kept + 1) : steps
  const shift = open ? 0 : Math.max(0, Math.ceil((t - until) / (7 * DAY))) * 7 * DAY
  return {
    author,
    type,
    soato: doc.soato,
    name: doc.name,
    approved: approved - shift,
    steps: finalSteps.map((s) => ({ ...s, t: atWorkHour(s.t - shift) })),
    stalled,
    open,
  }
}

function build(drafts: Draft[]): Application[] {
  const takenIds = SEED_APPLICATIONS.map((a) => a.documentId).filter((x): x is string => !!x)
  const firstNumber = SEED_APPLICATIONS.length + 1

  return drafts.map((d, i) => {
    const id = `app-g${String(i + 1).padStart(3, '0')}`
    // Bir kun ichidagi qadamlar tartibi buzilmasin: soat tasodifiy bo'lgani uchun keyingisini oldingisidan keyin qo'yamiz
    let prev = 0
    const times = d.steps.map((s) => (prev = Math.max(s.t, prev + 15 * 60_000)))
    let from: ApplicationStatus | null = null
    const history: HistoryEntry[] = d.steps.map((s, k) => {
      const by = s.org
        ? { id: d.author.userId, fullName: d.author.userName, organizationName: d.author.orgName }
        : s.by === 'gis'
          ? GIS
          : MARKAZ
      const entry: HistoryEntry = {
        id: `${id}-h${k}`,
        at: iso(times[k]),
        action: s.action,
        fromStatus: from,
        toStatus: s.to,
        by,
        comment: s.comment,
        ...(s.reasons ? { reasons: s.reasons } : {}),
      }
      from = s.to
      return entry
    })

    // 3-ilova: ID Markaz qabul qilganda beriladi; tartib raqami TT+SOATO+YIL bo'yicha davom etadi
    let documentId: string | null = null
    if (history.some((h) => h.action === 'ACCEPT')) {
      const seq =
        takenIds
          .map(parseDocumentId)
          .filter((p) => p && p.typeCode === d.type && p.soato === d.soato && p.year === 2026)
          .reduce((m, p) => Math.max(m, p!.seq), 0) + 1
      documentId = formatDocumentId(d.type, d.soato, 2026, seq)
      takenIds.push(documentId)
    }

    const region = REGIONS[d.soato.slice(0, 4)]
    const boundary = hexagon(
      +(region.lon + (rnd() - 0.5) * 0.16).toFixed(4),
      +(region.lat + (rnd() - 0.5) * 0.12).toFixed(4),
      BOUNDARY_SIZE[d.type],
    )
    const last = history[history.length - 1]
    const org = [...SEED_ORGANIZATIONS, ...GENERATED_ORGANIZATIONS].find((o) => o.id === d.author.orgId)!

    return {
      id,
      number: `A-2026-${String(firstNumber + i).padStart(4, '0')}`,
      status: last.toStatus,
      organization: { id: org.id, name: org.name, type: org.type },
      createdBy: { id: d.author.userId, fullName: d.author.userName },
      documentName: d.name,
      documentTypeCode: d.type,
      soatoCode: d.soato,
      approvedAt: iso(d.approved).slice(0, 10),
      decisionNumber: `${int(100, 1999)}${pick(['', '-Q', '/2', '-son'])}`,
      boundary,
      boundaryAreaHa: boundaryAreaHa(boundary),
      files: files(id, history[0].at, ALL_FILES),
      documentId,
      createdAt: history[0].at,
      updatedAt: last.at,
      statusChangedAt: last.at,
      statusBeforeBlock: null,
      history,
    }
  })
}

const GENERATED_COUNT = 180

const drafts = Array.from({ length: GENERATED_COUNT }, () => simulate(weighted(AUTHORS)))
  // PQ–252 dan oldinga surilib qolganlari va (juda kam) yakuniga yetmay qolgan tarixlar tashlanadi
  .filter((d) => d.approved >= EARLIEST && (d.stalled || d.open || d.steps[d.steps.length - 1].to === 'PUBLISHED'))
  // Ariza raqami yaratilish tartibida
  .sort((a, b) => a.steps[0].t - b.steps[0].t)

export const GENERATED_APPLICATIONS: Application[] = build(drafts)
