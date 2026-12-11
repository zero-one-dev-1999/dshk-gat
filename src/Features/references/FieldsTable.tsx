import { useTranslation } from 'react-i18next'

import type { FieldSpec } from '@/Api/references/types'
import { Badge } from '@/Components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table'

export default function FieldsTable({ fields }: { fields: FieldSpec[] }) {
  const { t } = useTranslation()
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead>{t('references.fieldName')}</TableHead>
            <TableHead>{t('references.alias')}</TableHead>
            <TableHead className="w-28">{t('references.type')}</TableHead>
            <TableHead>{t('references.domain')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {fields.map((f) => (
            <TableRow key={f.name} className="align-top">
              <TableCell className="font-mono text-xs">{f.name}</TableCell>
              <TableCell className="min-w-48 whitespace-normal">{f.alias}</TableCell>
              <TableCell className="font-mono text-xs text-muted-foreground">
                {f.type}
                {f.length ? `(${f.length})` : ''}
              </TableCell>
              <TableCell className="min-w-56 whitespace-normal">
                {f.domain ? (
                  <ul className="space-y-1">
                    {f.domain.map((d) => (
                      <li key={d.code} className="flex items-start gap-2 text-xs">
                        <Badge variant="outline" className="shrink-0 font-mono">
                          {d.code}
                        </Badge>
                        <span className="pt-0.5">{d.name}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
