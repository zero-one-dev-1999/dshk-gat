import { FileSpreadsheet, LoaderCircle, Printer } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useMe } from '@/Api/auth/useAuth'
import { REPORT_PERIOD_TYPES, type ReportPeriodType } from '@/Api/reports/types'
import { useConsolidatedReport } from '@/Api/reports/useReports'
import PageHeader from '@/Components/common/PageHeader'
import { Button } from '@/Components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select'
import { Skeleton } from '@/Components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/Components/ui/tabs'
import { useLookups } from '@/Features/applications/useLookups'
import ReportDocument from '@/Features/reports/ReportDocument'
import { buildReportSections, periodLabel, reportFileName } from '@/Features/reports/reportTables'
import { useReportPeriod } from '@/Features/reports/useReportPeriod'
import { formatDate, formatDateTime } from '@/Lib/format'

/** Yig'ma hisobot (Nizom 10-band): davr tanlanadi, hujjat ko'rinadi, Excel yoki PDF qilib olinadi */
export default function ReportsPage() {
  const { t } = useTranslation()
  const { period, type, options, setPeriod, setType } = useReportPeriod()
  const { data, isPending, isError, isPlaceholderData } = useConsolidatedReport({ period })
  const { data: me } = useMe()
  const { soatoName, documentTypeName } = useLookups()
  const [exporting, setExporting] = useState(false)
  const periodSelectLabel = useId()

  const sections = data ? buildReportSections(data, { t, regionName: soatoName, documentTypeName }) : []

  async function exportExcel() {
    if (!data) return
    setExporting(true)
    try {
      const { exportReportXlsx } = await import('@/Features/reports/exportReportXlsx')
      await exportReportXlsx(sections, {
        title: t('reports.doc.title'),
        lines: [
          `${t('reports.doc.period')}: ${periodLabel(data.period, t)} (${formatDate(data.from)} – ${formatDate(data.to)})`,
          `${t('reports.doc.comparedWith')}: ${formatDate(data.previousFrom)} – ${formatDate(data.previousTo)}`,
          `${t('reports.doc.generated')}: ${formatDateTime(data.generatedAt)}${me ? `, ${me.fullName}` : ''}`,
          ...(data.complete ? [] : [t('reports.doc.incomplete', { date: formatDate(data.to) })]),
        ],
        fileName: reportFileName(data.period, 'xlsx'),
      })
    } catch {
      toast.error(t('reports.exportError'))
    } finally {
      setExporting(false)
    }
  }

  const ready = !!data && !isPlaceholderData
  return (
    <>
      <div className="print:hidden">
        <PageHeader
          title={t('reports.title')}
          description={t('reports.subtitle')}
          actions={
            <>
              <Button variant="outline" onClick={exportExcel} disabled={!ready || exporting}>
                {exporting ? <LoaderCircle className="animate-spin" /> : <FileSpreadsheet />}
                {t('reports.exportExcel')}
              </Button>
              {/* Brauzerning chop etish oynasi: "PDF sifatida saqlash" — kirill va lotin matni shriftlari bilan */}
              <Button variant="outline" onClick={() => window.print()} disabled={!ready}>
                <Printer />
                {t('reports.exportPdf')}
              </Button>
            </>
          }
        />

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Tabs value={type} onValueChange={(v) => setType(v as ReportPeriodType)}>
            <TabsList aria-label={t('reports.periodType')}>
              {REPORT_PERIOD_TYPES.map((p) => (
                <TabsTrigger key={p} value={p}>
                  {t(`reports.types.${p}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <span id={periodSelectLabel} className="sr-only">
            {t('reports.period')}
          </span>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-60" aria-labelledby={periodSelectLabel}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map((key, i) => (
                <SelectItem key={key} value={key}>
                  {periodLabel(key, t)}
                  {/* Ro'yxatdagi birinchisi — joriy, hali tugamagan davr */}
                  {i === 0 && <span className="text-muted-foreground"> · {t('reports.inProgress')}</span>}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isError && !data ? (
        <p role="alert" className="rounded-xl border bg-card p-6 text-sm text-destructive">
          {t('reports.loadError')}
        </p>
      ) : isPending ? (
        <div className="space-y-4 rounded-xl border bg-card p-10">
          <Skeleton className="mx-auto h-6 w-2/3" />
          <Skeleton className="mx-auto h-4 w-1/3" />
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : (
        <ReportDocument report={data} sections={sections} author={me} stale={isPlaceholderData} />
      )}
    </>
  )
}
