import { ChartColumn, Table2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/Components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card'
import { Skeleton } from '@/Components/ui/skeleton'
import { cn } from '@/Lib/utils'

interface ChartCardProps {
  title: string
  description?: ReactNode
  /** Diagramma ostidagi izoh (masalan, oxirgi davr tugamaganini aytish) */
  footnote?: ReactNode
  loading?: boolean
  /** Ma'lumot yo'q — diagramma o'rniga izoh */
  empty?: boolean
  chart: ReactNode
  /**
   * Xuddi shu ma'lumot jadvalda. Rangni ajrata olmaydigan, ekran o'quvchi va aniq raqam kerak bo'lgan
   * foydalanuvchi uchun; berilmasa almashtirgich ko'rsatilmaydi.
   */
  table?: ReactNode
  className?: string
}

export default function ChartCard({
  title,
  description,
  footnote,
  loading,
  empty,
  chart,
  table,
  className,
}: ChartCardProps) {
  const { t } = useTranslation()
  const [asTable, setAsTable] = useState(false)
  const showTable = asTable && !!table

  return (
    <Card className={cn('gap-4', className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
        {table && !loading && !empty && (
          <CardAction>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-pressed={asTable}
              aria-label={t(asTable ? 'analytics.showChart' : 'analytics.showTable')}
              title={t(asTable ? 'analytics.showChart' : 'analytics.showTable')}
              onClick={() => setAsTable((v) => !v)}
            >
              {asTable ? <ChartColumn /> : <Table2 />}
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {loading ? (
          <Skeleton className="h-56 w-full" />
        ) : empty ? (
          <p className="flex h-32 items-center justify-center text-sm text-muted-foreground">{t('analytics.empty')}</p>
        ) : showTable ? (
          table
        ) : (
          chart
        )}
        {footnote && !loading && !empty && <p className="text-xs text-muted-foreground">{footnote}</p>}
      </CardContent>
    </Card>
  )
}
