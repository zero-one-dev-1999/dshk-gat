/**
 * Yig'ma hisobotni Excel (.xlsx) faylga yozish (TZ 4.1.4.1, 12-band — hisobotlar eksport qilinadi).
 * Har bir bo'lim alohida varaq: tepada hisobot sarlavhasi va davri, so'ng jadval. Raqamlar matn emas,
 * son sifatida yoziladi — Excel'da qo'shish va saralash ishlaydi.
 *
 * Kutubxona faqat tugma bosilganda yuklanadi (alohida chunk) — sahifaning o'zi yengil qoladi.
 */
import type { Cell, Row, SheetData } from 'write-excel-file/browser'

import { saveBlob } from '@/Lib/format'

import { isDate, isRatio, numericColumns, type ReportCell, type ReportSection } from './reportTables'

export interface ReportFileMeta {
  title: string
  /** "Hisobot davri: Noyabr 2026 (01.11.2026 – 30.11.2026)" */
  lines: string[]
  fileName: string
}

const HEADER_FILL = '#E8EEF7'

function toCell(c: ReportCell): Cell {
  if (c === null) return null
  if (typeof c === 'number') return { value: c, type: Number }
  if (typeof c === 'string') return { value: c, type: String, wrap: true }
  if (isRatio(c)) return { value: c.ratio, type: Number, format: c.signed ? '+0%;-0%;0%' : '0%' }
  if (isDate(c)) return { value: new Date(c.date), type: Date, format: 'dd.mm.yyyy' }
  return null
}

const bordered = (cell: Cell, extra: object = {}): Cell =>
  cell !== null && typeof cell === 'object' && 'value' in cell
    ? { ...cell, borderStyle: 'thin', borderColor: '#B7C3D0', ...extra }
    : { value: '', type: String, borderStyle: 'thin', borderColor: '#B7C3D0', ...extra }

/** Excel varaq nomi: 31 belgigacha, : \ / ? * [ ] taqiqlangan */
const sheetName = (name: string) =>
  name
    .replace(/[:\\/?*[\]]/g, ' ')
    .slice(0, 31)
    .trim()

/** Ustun eni — eng uzun matn bo'yicha, lekin 10–60 belgi oralig'ida (uzun nom qatorga o'raladi) */
function columnWidths(rows: ReportCell[][], head: string[]): { width: number }[] {
  return head.map((h, i) => {
    const longest = Math.max(
      h.length,
      ...rows.map((r) => {
        const c = r[i]
        return typeof c === 'string' ? c.length : 10
      }),
    )
    return { width: Math.min(60, Math.max(10, longest + 2)) }
  })
}

function sheetData(s: ReportSection, meta: ReportFileMeta): SheetData {
  const info: Row[] = [
    [{ value: meta.title, type: String, fontWeight: 'bold', fontSize: 13 }],
    ...meta.lines.map((l): Row => [{ value: l, type: String }]),
    [null],
    [{ value: s.title, type: String, fontWeight: 'bold' }],
    ...(s.note ? [[{ value: s.note, type: String, fontStyle: 'italic' as const }]] : []),
  ]
  const numeric = numericColumns(s)
  const head: Row = s.head.map((h, i) =>
    bordered(
      { value: h, type: String, wrap: true },
      { fontWeight: 'bold', backgroundColor: HEADER_FILL, align: numeric[i] ? 'right' : 'left' },
    ),
  )
  const body: Row[] = s.rows.length
    ? s.rows.map((r) => r.map((c) => bordered(toCell(c))))
    : [[{ value: s.empty ?? '', type: String, fontStyle: 'italic' }]]
  const total: Row[] = s.total ? [s.total.map((c) => bordered(toCell(c), { fontWeight: 'bold' }))] : []
  return [...info, head, ...body, ...total]
}

export async function exportReportXlsx(sections: ReportSection[], meta: ReportFileMeta) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser')
  const blob = await writeXlsxFile(
    sections.map((s) => ({
      data: sheetData(s, meta),
      sheet: sheetName(s.sheet),
      columns: columnWidths(s.rows, s.head),
    })),
  ).toBlob()
  saveBlob(blob, meta.fileName)
}
