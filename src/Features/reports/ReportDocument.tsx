import { useTranslation } from 'react-i18next'

import type { Me } from '@/Api/auth/types'
import type { ConsolidatedReport } from '@/Api/reports/types'
import { Badge } from '@/Components/ui/badge'
import { formatDate, formatDateTime } from '@/Lib/format'
import { cn } from '@/Lib/utils'

import ReportTable from './ReportTable'
import { periodLabel, type ReportSection } from './reportTables'

interface Props {
  report: ConsolidatedReport
  sections: ReportSection[]
  author: Me | undefined
  /** Yangi davr yuklanayotganda eski hujjat xira ko'rinadi */
  stale?: boolean
}

/**
 * Hisobot hujjat ko'rinishida — ekranda ham, chop etilganda ham bir xil. Uzun ro'yxat (muddat buzilishlari)
 * sahifalarga bo'linadi; qisqa jadvallar bo'linmaydi.
 */
export default function ReportDocument({ report, sections, author, stale }: Props) {
  const { t } = useTranslation()
  const range = (from: string, to: string) => `${formatDate(from)} – ${formatDate(to)}`

  return (
    <article
      aria-busy={stale}
      className={cn(
        'rounded-xl border bg-card p-5 shadow-sm transition-opacity md:p-10 print:rounded-none print:border-0 print:p-0 print:shadow-none',
        stale && 'opacity-60',
      )}
    >
      <header className="space-y-1 border-b pb-6 text-center">
        <p className="text-sm text-muted-foreground">{t('app.fullName')}</p>
        <h2 className="text-xl font-semibold text-balance">{t('reports.doc.title')}</h2>
        <p className="flex flex-wrap items-center justify-center gap-2 text-base">
          <span className="font-medium">{periodLabel(report.period, t)}</span>
          <span className="text-muted-foreground">({range(report.from, report.to)})</span>
          {!report.complete && <Badge variant="secondary">{t('reports.inProgress')}</Badge>}
        </p>
      </header>

      <dl className="grid gap-x-8 gap-y-1 border-b py-4 text-sm sm:grid-cols-[auto_1fr]">
        <dt className="text-muted-foreground">{t('reports.doc.comparedWith')}</dt>
        <dd>{range(report.previousFrom, report.previousTo)}</dd>
        <dt className="text-muted-foreground">{t('reports.doc.generated')}</dt>
        <dd>{formatDateTime(report.generatedAt)}</dd>
        {author && (
          <>
            <dt className="text-muted-foreground">{t('reports.doc.author')}</dt>
            <dd>
              {author.fullName}, {author.position}
            </dd>
          </>
        )}
      </dl>
      {!report.complete && (
        <p className="mt-4 rounded-md bg-muted px-3 py-2 text-sm">
          {t('reports.doc.incomplete', { date: formatDate(report.to) })}
        </p>
      )}

      {sections.map((s) => (
        <section
          key={s.id}
          aria-labelledby={`report-${s.id}`}
          // Muddat buzilishlari ro'yxati uzun bo'lishi mumkin — u sahifalarga bo'linadi, qolganlari butun turadi
          className={cn('mt-8 space-y-2', s.id !== 'violations' && 'break-inside-avoid')}
        >
          <h3 id={`report-${s.id}`} className="text-base font-semibold break-after-avoid">
            {s.title}
          </h3>
          {s.note && <p className="text-xs text-muted-foreground">{s.note}</p>}
          <ReportTable section={s} />
        </section>
      ))}

      <footer className="mt-10 space-y-6 border-t pt-4 text-xs text-muted-foreground break-inside-avoid">
        <p>{t('reports.doc.basis')}</p>
        <p className="flex flex-wrap gap-x-10 gap-y-4 text-sm text-foreground">
          <span>{t('reports.doc.signature')}: ____________________</span>
          <span>{t('reports.doc.date')}: ____________________</span>
        </p>
      </footer>
    </article>
  )
}
