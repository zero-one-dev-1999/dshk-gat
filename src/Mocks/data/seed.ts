/**
 * Mock backend'ning boshlang'ich ma'lumotlari (birinchi ishga tushishda IndexedDB'ga yoziladi).
 *
 * Parollar ochiq: bu "server" tomoni simulyatsiyasi, brauzerdagi tekshiruv xavfsizlik chegarasi emas.
 * Haqiqiy tizimda kirish OneID / ERI orqali (Nizom 21-band) — frontend faqat token oladi.
 */
import type { OrganizationType, Role } from '@/Api/auth/types'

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
  organizationId: string
  roles: Role[]
  active: boolean
}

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
    password: 'Admin@2026',
    fullName: 'Rustam Karimov',
    position: 'Tizim administratori',
    organizationId: CENTER_ORG_ID,
    roles: ['SYSTEM_ADMIN'],
    active: true,
  },
  {
    id: 'u-markaz',
    username: 'markaz',
    password: 'Markaz@2026',
    fullName: 'Dilnoza Ergasheva',
    position: 'Bosh mutaxassis',
    organizationId: CENTER_ORG_ID,
    roles: ['CENTER_SPECIALIST'],
    active: true,
  },
  {
    id: 'u-gis',
    username: 'gis',
    password: 'Gis@2026',
    fullName: 'Jasur Nazarov',
    position: 'GIS mutaxassisi',
    organizationId: CENTER_ORG_ID,
    roles: ['GIS_SPECIALIST'],
    active: true,
  },
  {
    id: 'u-tashkilot',
    username: 'tashkilot',
    password: 'Tashkilot@2026',
    fullName: 'Bobur Alimov',
    position: "Mas'ul xodim",
    organizationId: DEMO_ORG_ID,
    roles: ['ORG_ADMIN'],
    active: true,
  },
  {
    id: 'u-xodim',
    username: 'xodim',
    password: 'Xodim@2026',
    fullName: 'Malika Saidova',
    position: 'Muhandis-loyihachi',
    organizationId: DEMO_ORG_ID,
    roles: ['ORG_EMPLOYEE'],
    active: true,
  },
]
