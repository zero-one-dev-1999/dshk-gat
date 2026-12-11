/**
 * Mock backend'ning boshlang'ich ma'lumotlari (birinchi ishga tushishda IndexedDB'ga yoziladi).
 *
 * Parollar ochiq: bu "server" tomoni simulyatsiyasi, brauzerdagi tekshiruv xavfsizlik chegarasi emas.
 * Haqiqiy tizimda kirish OneID / ERI orqali (Nizom 21-band) — frontend faqat token oladi.
 */
import type { OrganizationType, Role } from '@/Api/auth/types'
import type { EmployeeDocument, EmployeeStatus } from '@/Api/employees/types'

export interface DbOrganization {
  id: string
  name: string
  type: OrganizationType
  tin: string | null
}

export interface DbUser {
  id: string
  username: string
  password: string
  fullName: string
  position: string
  phone: string
  email: string
  organizationId: string
  roles: Role[]
  /** Faqat ACTIVE tizimga kira oladi */
  status: EmployeeStatus
  /** Vakolatni tasdiqlovchi hujjat; mazmuni db blob'ida (`emp-doc:<id>`) */
  document: EmployeeDocument | null
  submittedAt: string | null
  submittedById: string | null
  decidedAt: string | null
  decidedById: string | null
  rejectReason: string | null
}

/** Tizim ishga tushganda mavjud bo'lgan foydalanuvchilar — ro'yxatdan o'tish jarayonisiz */
const seeded = {
  status: 'ACTIVE' as const,
  document: null,
  submittedAt: null,
  submittedById: null,
  decidedAt: null,
  decidedById: null,
  rejectReason: null,
}

const orderDoc = (name: string, at: string): EmployeeDocument => ({
  name,
  size: 412_000,
  mimeType: 'application/pdf',
  uploadedAt: at,
})

export const CENTER_ORG_ID = 'org-center'
export const DEMO_ORG_ID = 'org-shaharloyiha'

export const SEED_ORGANIZATIONS: DbOrganization[] = [
  {
    id: CENTER_ORG_ID,
    name: 'Urbanizatsiya va shaharsozlik hujjatlarini ishlab chiqish respublika markazi',
    type: 'CENTER',
    tin: null,
  },
  { id: DEMO_ORG_ID, name: '"Shaharloyiha" MChJ (namunaviy)', type: 'PROJECT_ORG', tin: '300000001' },
  { id: 'org-hududloyiha', name: '"Hududloyiha" DUK (namunaviy)', type: 'PROJECT_ORG', tin: '300000002' },
]

/** Login sahifasidagi "Demo akkauntlar" ro'yxati ham shu yerdan olinadi */
export const SEED_USERS: DbUser[] = [
  {
    id: 'u-admin',
    username: 'admin',
    phone: '+998712000001',
    email: 'r.karimov@markaz.uz',
    password: 'Admin@2026',
    fullName: 'Rustam Karimov',
    position: 'Tizim administratori',
    organizationId: CENTER_ORG_ID,
    roles: ['SYSTEM_ADMIN'],
    ...seeded,
  },
  {
    id: 'u-markaz',
    username: 'markaz',
    phone: '+998712000002',
    email: 'd.ergasheva@markaz.uz',
    password: 'Markaz@2026',
    fullName: 'Dilnoza Ergasheva',
    position: 'Bosh mutaxassis',
    organizationId: CENTER_ORG_ID,
    roles: ['CENTER_SPECIALIST'],
    ...seeded,
  },
  {
    id: 'u-gis',
    username: 'gis',
    phone: '+998712000003',
    email: 'j.nazarov@markaz.uz',
    password: 'Gis@2026',
    fullName: 'Jasur Nazarov',
    position: 'GIS mutaxassisi',
    organizationId: CENTER_ORG_ID,
    roles: ['GIS_SPECIALIST'],
    ...seeded,
  },
  {
    id: 'u-tashkilot',
    username: 'tashkilot',
    phone: '+998901110001',
    email: 'b.alimov@shaharloyiha.uz',
    password: 'Tashkilot@2026',
    fullName: 'Bobur Alimov',
    position: "Mas'ul xodim",
    organizationId: DEMO_ORG_ID,
    roles: ['ORG_ADMIN'],
    ...seeded,
  },
  {
    id: 'u-xodim',
    username: 'xodim',
    phone: '+998901110002',
    email: 'm.saidova@shaharloyiha.uz',
    password: 'Xodim@2026',
    fullName: 'Malika Saidova',
    position: 'Muhandis-loyihachi',
    organizationId: DEMO_ORG_ID,
    roles: ['ORG_EMPLOYEE'],
    ...seeded,
  },
  {
    id: 'u-hudud',
    username: 'hudud',
    phone: '+998912220001',
    email: 's.tursunov@hududloyiha.uz',
    password: 'Hudud@2026',
    fullName: 'Sardor Tursunov',
    position: "Mas'ul xodim",
    organizationId: 'org-hududloyiha',
    roles: ['ORG_ADMIN'],
    ...seeded,
  },
  // Markaz tasdig'ini kutayotgan xodimlar — biri muddatida, biri kechikkan (08.12 + 2 ish kuni)
  {
    id: 'u-aziz',
    username: 'aziz',
    phone: '+998901110003',
    email: 'a.rahimov@shaharloyiha.uz',
    password: 'Aziz@2026',
    fullName: 'Aziz Rahimov',
    position: 'Bosh muhandis',
    organizationId: DEMO_ORG_ID,
    roles: ['ORG_EMPLOYEE'],
    status: 'PENDING',
    document: orderDoc('Buyruq_45-K.pdf', '2026-12-10T09:20:00Z'),
    submittedAt: '2026-12-10T09:20:00Z',
    submittedById: 'u-tashkilot',
    decidedAt: null,
    decidedById: null,
    rejectReason: null,
  },
  {
    id: 'u-javlon',
    username: 'javlon',
    phone: '+998912220002',
    email: 'j.mirzayev@hududloyiha.uz',
    password: 'Javlon@2026',
    fullName: 'Javlon Mirzayev',
    position: 'Arxitektor',
    organizationId: 'org-hududloyiha',
    roles: ['ORG_EMPLOYEE'],
    status: 'PENDING',
    document: orderDoc('Buyruq_112.pdf', '2026-12-08T11:00:00Z'),
    submittedAt: '2026-12-08T11:00:00Z',
    submittedById: 'u-hudud',
    decidedAt: null,
    decidedById: null,
    rejectReason: null,
  },
  // Rad etilgan — admin tuzatib qayta yuborishi kerak
  {
    id: 'u-nodira',
    username: 'nodira',
    phone: '+998901110004',
    email: 'n.qosimova@shaharloyiha.uz',
    password: 'Nodira@2026',
    fullName: 'Nodira Qosimova',
    position: 'Muhandis',
    organizationId: DEMO_ORG_ID,
    roles: ['ORG_EMPLOYEE'],
    status: 'REJECTED',
    document: orderDoc('Buyruq_39-K.pdf', '2026-12-04T08:30:00Z'),
    submittedAt: '2026-12-04T08:30:00Z',
    submittedById: 'u-tashkilot',
    decidedAt: '2026-12-07T13:10:00Z',
    decidedById: 'u-admin',
    rejectReason:
      "Ilova qilingan buyruqda xodimning lavozimi ko'rsatilmagan. Buyruqning to'liq, imzolangan nusxasini yuklang.",
  },
]
