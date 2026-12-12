import { useTranslation } from 'react-i18next'

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table'
import { formatDate, formatNumber, formatPercent } from '@/Lib/format'
import { cn } from '@/Lib/utils'

import { isDate, isRatio, numericColumns, type ReportCell, type ReportSection } from './reportTables'

function formatCell(c: ReportCell): string {
  if (c === null) return '—'
  if (typeof c === 'number') return formatNumber(c, 1)
  if (typeof c === 'string') return c
  if (isRatio(c)) return (c.signed && c.ratio > 0 ? '+' : '') + formatPercent(c.ratio)
  if (isDate(c)) return formatDate(c.date)
  return ''
}

/** Hisobot jadvali: birinchi ustun — nom, qolganlari raqam (o'ngga), oxirida "Jami" */
export default function ReportTable({ section }: { section: ReportSection }) {
  const { t } = useTranslation()
  const { head, rows, total, empty } = section
  if (!rows.length) return <p className="text-sm text-muted-foreground italic">{empty ?? t('common.noData')}</p>

  const numeric = numericColumns(section)
  const cellClass = (i: number) => (numeric[i] ? 'text-right tabular-nums' : 'whitespace-normal')
  return (
    <Table className="text-[13px] print:text-[11px]">
      <TableHeader>
        <TableRow className="bg-muted/60 hover:bg-muted/60 print:bg-transparent">
          {head.map((h, i) => (
            <TableHead key={i} className={cn('h-auto py-2 whitespace-normal align-bottom', numeric[i] && 'text-right')}>
              {h}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r, ri) => (
          <TableRow key={ri} className="break-inside-avoid">
            {r.map((c, i) => (
              <TableCell key={i} className={cn('py-1.5', cellClass(i))}>
                {formatCell(c)}
              </TableCell>
            ))}
          </TableRow>
        ))}
        {total && (
          <TableRow className="border-t-2 font-semibold hover:bg-transparent">
            {total.map((c, i) => (
              <TableCell key={i} className={cn('py-1.5', cellClass(i))}>
                {formatCell(c)}
              </TableCell>
            ))}
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
