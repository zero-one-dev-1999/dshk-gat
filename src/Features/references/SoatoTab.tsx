import { Info, Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useSoato } from '@/Api/references/useReferences'
import { Badge } from '@/Components/ui/badge'
import { Card } from '@/Components/ui/card'
import { Input } from '@/Components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table'
import { cn } from '@/Lib/utils'

import { soatoTree } from './soatoTree'
import TableSkeleton from './TableSkeleton'

export default function SoatoTab() {
  const { t } = useTranslation()
  const { data, isPending } = useSoato()
  const [query, setQuery] = useState('')
  const rows = soatoTree(data ?? [], query)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('common.search')}
            className="pl-9"
          />
        </div>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Info className="size-4 shrink-0" />
          {t('references.soatoNote')}
        </p>
      </div>

      <Card className="py-0">
        {isPending ? (
          <TableSkeleton rows={8} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-32">{t('references.code')}</TableHead>
                <TableHead>{t('references.name')}</TableHead>
                <TableHead className="w-32">{t('references.level')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((u) => (
                <TableRow key={u.code} className={cn(u.level === 'REGION' && 'bg-muted/50 font-medium')}>
                  <TableCell className="font-mono">{u.code}</TableCell>
                  <TableCell className={cn(u.level !== 'REGION' && 'pl-8')}>{u.name}</TableCell>
                  <TableCell>
                    <Badge variant={u.level === 'REGION' ? 'secondary' : 'outline'}>
                      {t(`references.levels.${u.level}`)}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="py-10 text-center text-muted-foreground">
                    {t('common.noData')}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  )
}
