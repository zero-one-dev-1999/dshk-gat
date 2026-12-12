/**
 * Demo arizalar — har bir rol kirganda ro'yxat bo'sh bo'lmasin va oqimning turli holatlari ko'rinsin.
 * Hujjatlar va hududlar namunaviy; chegaralar taxminiy ko'pburchaklar.
 */
import { boundaryAreaHa } from '@/Api/applications/boundaryRules'
import type {
  Application,
  ApplicationFile,
  ApplicationStatus,
  BoundaryGeometry,
  FileKind,
  HistoryEntry,
  ReturnReason,
} from '@/Api/applications/types'

import { CENTER_ORG_ID, DEMO_ORG_ID, SEED_ORGANIZATIONS } from './seed'

const orgRef = (id: string) => {
  const o = SEED_ORGANIZATIONS.find((x) => x.id === id)!
  return { id: o.id, name: o.name, type: o.type }
}
const orgName = (id: string) => orgRef(id).name

const PEOPLE = {
  tashkilot: { id: 'u-tashkilot', fullName: 'Bobur Alimov', organizationName: orgName(DEMO_ORG_ID) },
  markaz: { id: 'u-markaz', fullName: 'Dilnoza Ergasheva', organizationName: orgName(CENTER_ORG_ID) },
  gis: { id: 'u-gis', fullName: 'Jasur Nazarov', organizationName: orgName(CENTER_ORG_ID) },
  hudud: { id: 'u-hudud', fullName: 'Sardor Tursunov', organizationName: orgName('org-hududloyiha') },
  qurilish: { id: 'u-qurilish', fullName: 'Otabek Xolmatov', organizationName: orgName('org-qurilish') },
  admin: { id: 'u-admin', fullName: 'Rustam Karimov', organizationName: orgName(CENTER_ORG_ID) },
}

/** Markaz atrofida noto'g'ri olti burchak — haqiqiy chegaraga o'xshash bo'lsin */
export function hexagon(lon: number, lat: number, size: number): BoundaryGeometry {
  const k = [1, 0.8, 1.1, 0.9, 1.2, 0.85]
  const ring = k.map((r, i) => {
    const a = (Math.PI / 3) * i + 0.3
    return [+(lon + Math.cos(a) * size * r * 1.3).toFixed(6), +(lat + Math.sin(a) * size * r).toFixed(6)] as [
      number,
      number,
    ]
  })
  return { type: 'MultiPolygon', coordinates: [[[...ring, ring[0]]]] }
}

const FILE_META: Record<FileKind, { name: string; size: number; mimeType: string }> = {
  MAIN_DRAWING: { name: 'Asosiy_chizma.pdf', size: 18_400_000, mimeType: 'application/pdf' },
  EXPLANATORY_NOTE: { name: 'Tushuntirish_xati.pdf', size: 2_350_000, mimeType: 'application/pdf' },
  APPROVAL_DOCUMENT: { name: 'Tasdiqlash_qarori.pdf', size: 640_000, mimeType: 'application/pdf' },
}
export const files = (appId: string, at: string, kinds: FileKind[]): ApplicationFile[] =>
  kinds.map((kind) => ({ id: `${appId}-${kind}`, kind, uploadedAt: at, ...FILE_META[kind] }))
export const ALL_FILES: FileKind[] = ['MAIN_DRAWING', 'EXPLANATORY_NOTE', 'APPROVAL_DOCUMENT']

type Step = [HistoryEntry['action'], ApplicationStatus, keyof typeof PEOPLE, string, string | null, ReturnReason[]?]

function history(appId: string, steps: Step[]): HistoryEntry[] {
  let from: ApplicationStatus | null = null
  return steps.map(([action, to, who, at, comment, reasons], i) => {
    const entry: HistoryEntry = {
      id: `${appId}-h${i}`,
      at,
      action,
      fromStatus: from,
      toStatus: to,
      by: PEOPLE[who],
      comment,
      ...(reasons ? { reasons } : {}),
    }
    from = to
    return entry
  })
}

interface SeedInput {
  id: string
  number: string
  orgId: string
  author: keyof typeof PEOPLE
  documentName: string
  documentTypeCode: string
  soatoCode: string
  approvedAt: string
  decisionNumber: string
  boundary: BoundaryGeometry | null
  fileKinds: FileKind[]
  steps: Step[]
  documentId?: string
  statusBeforeBlock?: ApplicationStatus
}

function app(s: SeedInput): Application {
  const h = history(s.id, s.steps)
  const last = h[h.length - 1]
  return {
    id: s.id,
    number: s.number,
    status: last.toStatus,
    organization: orgRef(s.orgId),
    createdBy: { id: PEOPLE[s.author].id, fullName: PEOPLE[s.author].fullName },
    documentName: s.documentName,
    documentTypeCode: s.documentTypeCode,
    soatoCode: s.soatoCode,
    approvedAt: s.approvedAt,
    decisionNumber: s.decisionNumber,
    boundary: s.boundary,
    boundaryAreaHa: s.boundary && boundaryAreaHa(s.boundary),
    files: files(s.id, h[0].at, s.fileKinds),
    documentId: s.documentId ?? null,
    createdAt: h[0].at,
    updatedAt: last.at,
    statusChangedAt: last.at,
    statusBeforeBlock: s.statusBeforeBlock ?? null,
    history: h,
  }
}

export const SEED_APPLICATIONS: Application[] = [
  app({
    id: 'app-0001',
    number: 'A-2026-0001',
    orgId: DEMO_ORG_ID,
    author: 'tashkilot',
    documentName: 'Olmazor tumani Qorasaroy MFY hududining batafsil rejalashtirish loyihasi',
    documentTypeCode: 'БРЛ',
    soatoCode: '1726280',
    approvedAt: '2026-10-20',
    decisionNumber: '1450-Q',
    boundary: hexagon(69.218, 41.352, 0.006),
    fileKinds: ALL_FILES,
    documentId: 'БРЛ–1726280–2026–0001',
    steps: [
      ['CREATE', 'DRAFT', 'tashkilot', '2026-10-27T09:12:00Z', null],
      ['SUBMIT', 'SUBMITTED', 'tashkilot', '2026-10-28T11:40:00Z', null],
      ['ACCEPT', 'IN_GIS', 'markaz', '2026-10-30T08:05:00Z', null],
      ['GIS_APPROVE', 'APPROVED', 'gis', '2026-11-05T14:20:00Z', null],
      ['PUBLISH', 'PUBLISHED', 'markaz', '2026-11-06T10:00:00Z', null],
    ],
  }),
  app({
    id: 'app-0002',
    number: 'A-2026-0002',
    orgId: DEMO_ORG_ID,
    author: 'tashkilot',
    documentName: 'Nurafshon shahri bosh rejasi',
    documentTypeCode: 'БР',
    soatoCode: '1727401',
    approvedAt: '2026-11-25',
    decisionNumber: '312',
    boundary: hexagon(69.36, 41.04, 0.03),
    fileKinds: ALL_FILES,
    steps: [
      ['CREATE', 'DRAFT', 'tashkilot', '2026-11-30T07:30:00Z', null],
      ['SUBMIT', 'SUBMITTED', 'tashkilot', '2026-12-01T10:15:00Z', null],
      [
        'RETURN',
        'RETURNED',
        'markaz',
        '2026-12-03T12:45:00Z',
        "Tasdiqlovchi hujjatda qaror raqami arizadagidan farq qiladi (312 va 312-Q). Qaror nusxasini qayta yuklang yoki raqamni to'g'rilang.",
        ['MISMATCH'],
      ],
    ],
  }),
  app({
    id: 'app-0003',
    number: 'A-2026-0003',
    orgId: DEMO_ORG_ID,
    author: 'tashkilot',
    documentName: 'Yunusobod tumani "Bodomzor" hududi master rejasi',
    documentTypeCode: 'МР',
    soatoCode: '1726266',
    approvedAt: '2026-12-04',
    decisionNumber: '88-MR',
    boundary: hexagon(69.285, 41.368, 0.01),
    fileKinds: ALL_FILES,
    steps: [
      ['CREATE', 'DRAFT', 'tashkilot', '2026-12-08T06:50:00Z', null],
      ['SUBMIT', 'SUBMITTED', 'tashkilot', '2026-12-09T09:00:00Z', null],
    ],
  }),
  app({
    id: 'app-0004',
    number: 'A-2026-0004',
    orgId: DEMO_ORG_ID,
    author: 'tashkilot',
    documentName: 'Samarqand shahri markaziy qismining batafsil rejalashtirish loyihasi',
    documentTypeCode: 'БРЛ',
    soatoCode: '1718401',
    approvedAt: '2026-12-09',
    decisionNumber: '',
    boundary: null,
    fileKinds: ['MAIN_DRAWING'],
    steps: [['CREATE', 'DRAFT', 'tashkilot', '2026-12-10T13:05:00Z', null]],
  }),
  app({
    id: 'app-0005',
    number: 'A-2026-0005',
    orgId: 'org-hududloyiha',
    author: 'hudud',
    documentName: 'Urganch shahri bosh rejasi',
    documentTypeCode: 'БР',
    soatoCode: '1733401',
    approvedAt: '2026-11-28',
    decisionNumber: '27/4',
    boundary: hexagon(60.633, 41.55, 0.035),
    fileKinds: ALL_FILES,
    documentId: 'БР–1733401–2026–0001',
    steps: [
      ['CREATE', 'DRAFT', 'hudud', '2026-12-02T08:00:00Z', null],
      ['SUBMIT', 'SUBMITTED', 'hudud', '2026-12-02T15:30:00Z', null],
      ['ACCEPT', 'IN_GIS', 'markaz', '2026-12-04T09:10:00Z', null],
    ],
  }),
  // Markaz navbati: muddati o'tgan yangi ariza (03.12 + 3 ish kuni)
  app({
    id: 'app-0006',
    number: 'A-2026-0006',
    orgId: 'org-hududloyiha',
    author: 'hudud',
    documentName: "Farg'ona shahri bosh rejasi",
    documentTypeCode: 'БР',
    soatoCode: '1730401',
    approvedAt: '2026-11-24',
    decisionNumber: '45-Q',
    boundary: hexagon(71.785, 40.385, 0.03),
    fileKinds: ALL_FILES,
    steps: [
      ['CREATE', 'DRAFT', 'hudud', '2026-11-27T10:20:00Z', null],
      ['SUBMIT', 'SUBMITTED', 'hudud', '2026-12-03T08:45:00Z', null],
    ],
  }),
  // Markaz navbati: GIS kamchilik topib qaytargan — Markaz tashkilotga qaytaradimi yoki GIS'ga qayta yuboradimi
  app({
    id: 'app-0007',
    number: 'A-2026-0007',
    orgId: DEMO_ORG_ID,
    author: 'tashkilot',
    documentName: 'Sergeli tumani "Quyosh" mahallasining batafsil rejalashtirish loyihasi',
    documentTypeCode: 'БРЛ',
    soatoCode: '1726283',
    approvedAt: '2026-11-18',
    decisionNumber: '1388-Q',
    boundary: hexagon(69.22, 41.225, 0.008),
    fileKinds: ALL_FILES,
    documentId: 'БРЛ–1726283–2026–0001',
    steps: [
      ['CREATE', 'DRAFT', 'tashkilot', '2026-11-20T09:00:00Z', null],
      ['SUBMIT', 'SUBMITTED', 'tashkilot', '2026-11-24T11:30:00Z', null],
      ['ACCEPT', 'IN_GIS', 'markaz', '2026-11-26T07:15:00Z', null],
      [
        'GIS_RETURN',
        'GIS_RETURNED',
        'gis',
        '2026-12-10T12:40:00Z',
        "Chegaraning shimoli-g'arbiy qismi Sergeli tumani ma'muriy chegarasidan ~120 m chiqib ketgan. Chizmadagi chegara bilan solishtirib, tashkilotdan aniqlashtirish kerak.",
      ],
    ],
  }),
  // Markaz navbati: GIS tasdiqlagan, bazaga yuklashni kutmoqda
  app({
    id: 'app-0008',
    number: 'A-2026-0008',
    orgId: 'org-hududloyiha',
    author: 'hudud',
    documentName: 'Buxoro shahri bosh rejasi',
    documentTypeCode: 'БР',
    soatoCode: '1706401',
    approvedAt: '2026-11-10',
    decisionNumber: '311/2',
    boundary: hexagon(64.42, 39.77, 0.035),
    fileKinds: ALL_FILES,
    documentId: 'БР–1706401–2026–0001',
    steps: [
      ['CREATE', 'DRAFT', 'hudud', '2026-11-12T08:00:00Z', null],
      ['SUBMIT', 'SUBMITTED', 'hudud', '2026-11-13T10:00:00Z', null],
      ['ACCEPT', 'IN_GIS', 'markaz', '2026-11-17T09:30:00Z', null],
      ['GIS_APPROVE', 'APPROVED', 'gis', '2026-12-10T15:05:00Z', null],
    ],
  }),
  // Tashkiloti bloklangan — Markaz navbatidan chiqib, BLOCKED da turibdi
  app({
    id: 'app-0009',
    number: 'A-2026-0009',
    orgId: 'org-qurilish',
    author: 'qurilish',
    documentName: 'Samarqand shahri Registon ansambli atrofi hududining batafsil rejalashtirish loyihasi',
    documentTypeCode: 'БР',
    soatoCode: '1718',
    approvedAt: '2026-11-25',
    decisionNumber: '77-Q',
    boundary: hexagon(66.975, 39.655, 0.006),
    fileKinds: ALL_FILES,
    statusBeforeBlock: 'SUBMITTED',
    steps: [
      ['CREATE', 'DRAFT', 'qurilish', '2026-11-27T08:00:00Z', null],
      ['SUBMIT', 'SUBMITTED', 'qurilish', '2026-12-03T09:40:00Z', null],
      [
        'BLOCK',
        'BLOCKED',
        'admin',
        '2026-12-05T10:00:00Z',
        'Tashkilotning shaharsozlik hujjatlarini ishlab chiqish litsenziyasi muddati tugagan (Markaz xati, 05.12.2026).',
      ],
    ],
  }),
]
