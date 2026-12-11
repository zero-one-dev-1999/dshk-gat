/** Hujjat turi — 3-ilova (identifikatsiya tartibi), 4-band */
export interface DocumentType {
  /** ID tarkibidagi kod: БР, БРЛ, ... */
  code: string
  name: string
  /** Shaharsozlik kodeksidagi asos */
  legalBasis: string
}

export type SoatoLevel = 'REGION' | 'DISTRICT' | 'CITY'

export interface SoatoUnit {
  code: string
  name: string
  level: SoatoLevel
  parentCode: string | null
}

/** Talablar (2-ilova) — atribut maydoni turi */
export type FieldType = 'Text' | 'Double' | 'Short' | 'Long' | 'Date'

export interface CodedValue {
  code: string
  name: string
}

export interface FieldSpec {
  name: string
  alias: string
  type: FieldType
  /** Text maydon uzunligi */
  length?: number
  /** Kodlangan qiymatlar (domain) — faqat shu qiymatlar ruxsat etiladi */
  domain?: CodedValue[]
}

export type GeometryType = 'Point' | 'Polyline' | 'Polygon' | 'Table'

export type LayerGroup = 'MAIN' | 'TRANSPORT' | 'ENGINEERING' | 'GEOLOGY' | 'ENVIRONMENT'

export interface LayerSpec {
  /** Qatlamning tizimdagi nomi: Funksiya, Chegara, BVI, ... */
  name: string
  title: string
  description: string
  group: LayerGroup
  geometryType: GeometryType
  /** Talablardagi band va jadval raqami */
  source: string
  fields: FieldSpec[]
  /** Manbadagi noaniqlik yoki ziddiyat — ochiq savol sifatida ko'rsatiladi */
  sourceNote?: string
}

export interface LayerCatalog {
  /** 1-jadval: barcha qatlamlar uchun umumiy maydonlar */
  commonFields: FieldSpec[]
  coordinateSystem: string
  layers: LayerSpec[]
}
