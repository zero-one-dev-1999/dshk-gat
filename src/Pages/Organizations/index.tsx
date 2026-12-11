import { Building2, Plus, Search } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'

import { ORGANIZATION_STATUSES, type Organization, type OrganizationStatus } from '@/Api/organizations/types'
import { useOrganizations } from '@/Api/organizations/useOrganizations'
import EmptyState from '@/Components/common/EmptyState'
import FilterField from '@/Components/common/FilterField'
import FilterPopover from '@/Components/common/FilterPopover'
import PageHeader from '@/Components/common/PageHeader'
import SearchSelect from '@/Components/common/SearchSelect'
import { Button } from '@/Components/ui/button'
import { Card } from '@/Components/ui/card'
import { Input } from '@/Components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table'
import { useLookups } from '@/Features/applications/useLookups'
import OrganizationFormDialog from '@/Features/organizations/OrganizationFormDialog'
import OrganizationSheet from '@/Features/organizations/OrganizationSheet'
import OrganizationStatusBadge from '@/Features/organizations/OrganizationStatusBadge'
import TableSkeleton from '@/Features/references/TableSkeleton'

/** Loyiha tashkilotlari reyestri — tizim administratori ro'yxatga oladi, admin beradi va bloklaydi */
export default function OrganizationsPage() {
  const { t } = useTranslation()
  const { soatoName, regionOptions } = useLookups()

  // Hudud va holat URL'da; qidiruv matni — sahifa ichida
  const [params, setParams] = useSearchParams()
  const setParam = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  const region = params.get('region')
  const status = ORGANIZATION_STATUSES.find((s) => s === params.get('status')) ?? null
  const [query, setQuery] = useState('')
  const q = useDeferredValue(query.trim())
  const activeFilters = [q, region, status].filter(Boolean).length
  const resetFilters = () => {
    setQuery('')
    setParams({}, { replace: true })
  }

  const { data, isPending, isFetching } = useOrganizations({
    type: 'PROJECT_ORG',
    q: q || undefined,
    soatoCode: region ?? undefined,
    status: status ?? undefined,
  })

  const [selected, setSelected] = useState<Organization | null>(null)
  const [form, setForm] = useState<{ open: boolean; organization: Organization | null }>({
    open: false,
    organization: null,
  })

  return (
    <>
      <PageHeader
        title={t('organizations.title')}
        description={t('organizations.subtitle')}
        actions={
          <>
            <FilterPopover activeCount={activeFilters} onReset={resetFilters}>
              <FilterField label={t('organizations.filters.search')}>
                {(id) => (
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
                    <Input
                      aria-labelledby={id}
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t('organizations.filters.searchPlaceholder')}
                      className="pl-8"
                    />
                  </div>
                )}
              </FilterField>
              <FilterField label={t('organizations.fields.soatoCode')}>
                {(id) => (
                  <SearchSelect
                    labelledBy={id}
                    value={region}
                    onChange={(v) => setParam('region', v)}
                    options={regionOptions}
                    placeholder={t('organizations.filters.allRegions')}
                    searchPlaceholder={t('organizations.filters.searchRegion')}
                    emptyText={t('common.noData')}
                    clearLabel={t('filters.clear')}
                  />
                )}
              </FilterField>
              <FilterField label={t('organizations.columns.status')}>
                {(id) => (
                  <SearchSelect
                    labelledBy={id}
                    value={status}
                    onChange={(v) => setParam('status', v as OrganizationStatus | null)}
                    options={ORGANIZATION_STATUSES.map((s) => ({ value: s, label: t(`organizations.status.${s}`) }))}
                    placeholder={t('organizations.filters.allStatuses')}
                    searchPlaceholder={t('common.search')}
                    emptyText={t('common.noData')}
                    clearLabel={t('filters.clear')}
                  />
                )}
              </FilterField>
            </FilterPopover>
            <Button onClick={() => setForm({ open: true, organization: null })}>
              <Plus />
              {t('organizations.add')}
            </Button>
          </>
        }
      />

      {isPending ? (
        <Card className="py-0">
          <TableSkeleton rows={5} />
        </Card>
      ) : !data?.length ? (
        <EmptyState
          icon={Building2}
          title={t(activeFilters ? 'common.noData' : 'organizations.empty')}
          description={activeFilters ? undefined : t('organizations.emptyHint')}
        />
      ) : (
        <Card className="gap-0 py-0">
          <Table className={isFetching ? 'opacity-60 transition-opacity' : undefined}>
            <TableHeader>
              <TableRow>
                <TableHead>{t('organizations.columns.organization')}</TableHead>
                <TableHead className="hidden lg:table-cell">{t('organizations.fields.soatoCode')}</TableHead>
                <TableHead className="hidden md:table-cell">{t('organizations.columns.admin')}</TableHead>
                <TableHead className="hidden text-right sm:table-cell">
                  {t('organizations.columns.employees')}
                </TableHead>
                <TableHead className="hidden text-right sm:table-cell">
                  {t('organizations.columns.applications')}
                </TableHead>
                <TableHead>{t('organizations.columns.status')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((o) => (
                <TableRow key={o.id} className="cursor-pointer" onClick={() => setSelected(o)}>
                  <TableCell className="max-w-sm align-top whitespace-normal">
                    <button
                      type="button"
                      className="text-left font-medium hover:underline"
                      onClick={(ev) => {
                        ev.stopPropagation()
                        setSelected(o)
                      }}
                    >
                      {o.name}
                    </button>
                    <p className="font-mono text-xs text-muted-foreground">{o.tin}</p>
                  </TableCell>
                  <TableCell className="hidden align-top whitespace-normal lg:table-cell">
                    {o.soatoCode ? soatoName(o.soatoCode) : '—'}
                  </TableCell>
                  <TableCell className="hidden align-top md:table-cell">
                    {o.admin ? (
                      <>
                        <p className="text-sm">{o.admin.fullName}</p>
                        <p className="font-mono text-xs text-muted-foreground">{o.admin.username}</p>
                      </>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-right align-top tabular-nums sm:table-cell">
                    {o.employeeCount}
                  </TableCell>
                  <TableCell className="hidden text-right align-top tabular-nums sm:table-cell">
                    {o.applicationCount}
                  </TableCell>
                  <TableCell className="align-top">
                    <OrganizationStatusBadge status={o.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <OrganizationSheet
        organization={selected}
        onClose={() => setSelected(null)}
        onChanged={setSelected}
        onEdit={(organization) => {
          // Ikki modal ustma-ust turmasin: panel yopiladi, saqlangach yangi holat bilan qayta ochiladi
          setSelected(null)
          setForm({ open: true, organization })
        }}
      />
      <OrganizationFormDialog
        open={form.open}
        organization={form.organization}
        onClose={() => setForm((f) => ({ ...f, open: false }))}
        onSaved={setSelected}
      />
    </>
  )
}
