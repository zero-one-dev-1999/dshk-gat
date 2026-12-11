/**
 * Ariza holatlari. Oqim (rahbar javoblari + Nizom):
 *   Tashkilot: DRAFT → SUBMITTED
 *   Markaz:    SUBMITTED → IN_GIS (qabul) | RETURNED (tashkilotga qaytarish)
 *   GIS:       IN_GIS → APPROVED (tasdiq) | GIS_RETURNED (avval Markazga qaytadi)
 *   Markaz:    GIS_RETURNED → IN_GIS (qayta yuborish) | RETURNED (tashkilotga)
 *   Markaz:    APPROVED → PUBLISHED ("Yuklash" — bazaga yozish)
 *   Tizim administratori tashkilotni bloklasa, uning jarayondagi arizalari BLOCKED ga o'tadi va blokdan
 *   chiqarilganda oldingi holatiga qaytadi (rahbar qarori 2026-12-11). Holat amali emas — tashkilot bilan birga.
 */
import type { OrganizationRef } from '@/Api/auth/types'

export const APPLICATION_STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'RETURNED',
  'IN_GIS',
  'GIS_RETURNED',
  'APPROVED',
  'PUBLISHED',
  'BLOCKED',
] as const
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export const APPLICATION_ACTIONS = ['SUBMIT', 'ACCEPT', 'RETURN', 'GIS_APPROVE', 'GIS_RETURN', 'PUBLISH'] as const
export type ApplicationAction = (typeof APPLICATION_ACTIONS)[number]

/**
 * Markaz arizani qaytarish sabablari — Nizomning 29-bandi. Qaytarishda kamida bittasi tanlanadi:
 * Nizom "kamchiliklarning aniq sabablarini ko'rsatgan holda" xabar berishni talab qiladi.
 */
export const RETURN_REASONS = ['INCOMPLETE', 'MISMATCH', 'NOT_COMPLIANT', 'NO_APPROVAL_DOCUMENT'] as const
export type ReturnReason = (typeof RETURN_REASONS)[number]

/** Rahbar tasdiqlagan majburiy fayllar */
export const FILE_KINDS = ['MAIN_DRAWING', 'EXPLANATORY_NOTE', 'APPROVAL_DOCUMENT'] as const
export type FileKind = (typeof FILE_KINDS)[number]

export interface ApplicationFile {
  id: string
  kind: FileKind
  name: string
  size: number
  mimeType: string
  uploadedAt: string
}

/** GeoJSON (RFC 7946), WGS-84. Ariza faqat loyiha chegarasini olib keladi */
export type Position = [number, number]
export type PolygonCoords = Position[][]
export interface BoundaryGeometry {
  type: 'MultiPolygon'
  coordinates: PolygonCoords[]
}

export interface UserRef {
  id: string
  fullName: string
}

export interface HistoryEntry {
  id: string
  at: string
  /** CREATE — qoralama yaratildi; BLOCK/UNBLOCK — tashkilot bloklandi/blokdan chiqarildi; qolganlari holat amallari */
  action: ApplicationAction | 'CREATE' | 'BLOCK' | 'UNBLOCK'
  fromStatus: ApplicationStatus | null
  toStatus: ApplicationStatus
  by: UserRef & { organizationName: string }
  comment: string | null
  /** Faqat Markaz qaytarganda (RETURN) */
  reasons?: ReturnReason[]
}

/** Ariza formasidagi maydonlar (rahbar tasdiqlagan boshlang'ich ro'yxat) */
export interface ApplicationFields {
  documentName: string
  documentTypeCode: string
  soatoCode: string
  /** YYYY-MM-DD */
  approvedAt: string
  decisionNumber: string
}

export interface Application extends ApplicationFields {
  id: string
  /** Ariza raqami (A-2026-0001). Hujjat ID'si emas — u Markaz arizani qabul qilganda beriladi */
  number: string
  status: ApplicationStatus
  organization: OrganizationRef
  createdBy: UserRef
  boundary: BoundaryGeometry | null
  boundaryAreaHa: number | null
  files: ApplicationFile[]
  /** 3-ilova bo'yicha ID: TT–SOATO–YYYY–NNNN. Markaz qabul qilganda (ACCEPT) beriladi va o'zgarmaydi */
  documentId: string | null
  createdAt: string
  updatedAt: string
  statusChangedAt: string
  /** Faqat BLOCKED da: blokdan chiqarilganda qaytariladigan holat */
  statusBeforeBlock: ApplicationStatus | null
  history: HistoryEntry[]
}

/** Ro'yxatda tarix va fayllar kerak emas */
export type ApplicationListItem = Omit<Application, 'history' | 'files' | 'boundary'>

export interface Page<T> {
  items: T[]
  total: number
  page: number
  size: number
}

export interface ApplicationListParams {
  q?: string
  status?: ApplicationStatus
  page?: number
  size?: number
  /** updated — oxirgi o'zgargan tepada (standart); waiting — eng uzoq kutayotgan tepada (navbat) */
  sort?: 'updated' | 'waiting'
}

/** Foydalanuvchi ko'ra oladigan arizalar soni — bosh sahifa va menyu hisoblagichlari uchun */
export interface ApplicationStats {
  byStatus: Record<ApplicationStatus, number>
  /** Joriy bosqich muddati o'tganlar, holat bo'yicha */
  overdueByStatus: Record<ApplicationStatus, number>
}

/** Qoralama maydonlari bo'sh bo'lishi mumkin — to'liqlik yuborishda tekshiriladi */
export type ApplicationDraftInput = Partial<ApplicationFields> & { boundary?: BoundaryGeometry | null }

export interface ApplicationActionInput {
  action: ApplicationAction
  comment?: string
  /** RETURN uchun majburiy */
  reasons?: ReturnReason[]
}
