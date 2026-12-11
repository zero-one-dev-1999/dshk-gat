import { Fingerprint } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useDocumentTypes } from '@/Api/references/useReferences'
import { Badge } from '@/Components/ui/badge'
import { Card, CardContent } from '@/Components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table'

import TableSkeleton from './TableSkeleton'

export default function DocumentTypesTab() {
  const { t } = useTranslation()
  const { data, isPending } = useDocumentTypes()

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-wrap items-start gap-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Fingerprint className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-medium">{t('references.idFormat')}</p>
            <p className="text-sm text-muted-foreground">{t('references.idFormatHint')}</p>
          </div>
          <div className="space-y-1 text-right font-mono text-sm">
            <p className="text-muted-foreground">TT–SOATO–YYYY–NNNN</p>
            <p className="font-semibold">БР–1726280–2026–0001</p>
          </div>
        </CardContent>
      </Card>

      <Card className="py-0">
        {isPending ? (
          <TableSkeleton rows={6} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-24">{t('references.code')}</TableHead>
                <TableHead>{t('references.name')}</TableHead>
                <TableHead className="hidden md:table-cell">{t('references.legalBasis')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.map((d) => (
                <TableRow key={d.code}>
                  <TableCell>
                    <Badge variant="outline" className="font-mono">
                      {d.code}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-normal">{d.name}</TableCell>
                  <TableCell className="hidden whitespace-normal text-muted-foreground md:table-cell">
                    {d.legalBasis}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  )
}
