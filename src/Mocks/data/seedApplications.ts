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
}

/** Markaz atrofida noto'g'ri olti burchak — haqiqiy chegaraga o'xshash bo'lsin */
function hexagon(lon: number, lat: number, size: number): BoundaryGeometry {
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
const files = (appId: string, at: string, kinds: FileKind[]): ApplicationFile[] =>
  kinds.map((kind) => ({ id: `${appId}-${kind}`, kind, uploadedAt: at, ...FILE_META[kind] }))
const ALL_FILES: FileKind[] = ['MAIN_DRAWING', 'EXPLANATORY_NOTE', 'APPROVAL_DOCUMENT']

type Step = [HistoryEntry['action'], ApplicationStatus, keyof typeof PEOPLE, string, string | null]

function history(appId: string, steps: Step[]): HistoryEntry[] {
  let from: ApplicationStatus | null = null
  return steps.map(([action, to, who, at, comment], i) => {
    const entry: HistoryEntry = {
      id: `${appId}-h${i}`,
      at,
      action,
      fromStatus: from,
      toStatus: to,
      by: PEOPLE[who],
      comment,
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
]
