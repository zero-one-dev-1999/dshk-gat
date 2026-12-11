import { Search, UserPlus, Users } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'

import { canAny } from '@/Api/auth/accessRules'
import { useAccess } from '@/Api/auth/useAuth'
import { APPROVAL_WORKDAYS, employeeDeadline } from '@/Api/employees/employeeRules'
import { EMPLOYEE_STATUSES, type Employee, type EmployeeStatus } from '@/Api/employees/types'
import { useEmployees, useEmployeeStats } from '@/Api/employees/useEmployees'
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
import { Tabs, TabsList, TabsTrigger } from '@/Components/ui/tabs'
import DeadlineChip from '@/Features/applications/DeadlineChip'
import EmployeeFormDialog from '@/Features/employees/EmployeeFormDialog'
import EmployeeSheet from '@/Features/employees/EmployeeSheet'
import EmployeeStatusBadge from '@/Features/employees/EmployeeStatusBadge'
import TableSkeleton from '@/Features/references/TableSkeleton'
import { formatDate } from '@/Lib/format'
import { cn } from '@/Lib/utils'

type Tab = 'ALL' | EmployeeStatus
const TABS: Tab[] = ['ALL', ...EMPLOYEE_STATUSES]

/**
 * Bitta sahifa, ikki qarash:
 *   tashkilot admini — o'z xodimlari, qo'shish va rad etilganini tuzatib qayta yuborish;
 *   Markaz — loyiha tashkilotlari yuborgan xodimlar, tasdiqlash yoki rad etish.
 */
export default function EmployeesPage() {
  const { t } = useTranslation()
  const { data: access } = useAccess()
  const approver = canAny(access, ['EMPLOYEE_APPROVE'])
  const manager = canAny(access, ['EMPLOYEE_MANAGE'])

  // Tab va filtrlar URL'da — sahifa yangilansa yoki havola ulashilsa o'sha ko'rinish ochiladi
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
  const tab: Tab = TABS.find((s) => s === params.get('tab')) ?? (approver ? 'PENDING' : 'ALL')
  // Tashkilot filtri faqat tasdiqlovchiga: admin baribir faqat o'z tashkilotini ko'radi
  const organizationId = approver ? params.get('org') : null
  const { data: organizations, isPending: orgsPending } = useOrganizations({ type: 'PROJECT_ORG' }, approver)
  const [query, setQuery] = useState('')
  const q = useDeferredValue(query.trim())
  // Tasdiqlovchida qidiruv ham filtr oynasida — u ham filtr, sonda hisoblanadi
  const activeFilters = (organizationId ? 1 : 0) + (q ? 1 : 0)
  const resetFilters = () => {
    setQuery('')
    setParam('org', null)
  }

  // Filtr oynasida tashqi yorliq bilan (labelledBy), sahifada — o'z aria-label'i bilan
  const searchInput = (labelledBy?: string) => (
    <div className="relative">
      <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('employees.searchPlaceholder')}
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : t('employees.searchPlaceholder')}
        className="pl-8"
      />
    </div>
  )

  const scope = { organizationId: organizationId ?? undefined }
  const { data: stats } = useEmployeeStats(scope)
  const { data, isPending, isFetching } = useEmployees({
    ...scope,
    status: tab === 'ALL' ? undefined : tab,
    q: q || undefined,
  })

  const [selected, setSelected] = useState<Employee | null>(null)
  const [form, setForm] = useState<{ open: boolean; employee: Employee | null }>({ open: false, employee: null })

  const count = (s: Tab) =>
    stats ? (s === 'ALL' ? EMPLOYEE_STATUSES.reduce((sum, x) => sum + stats.byStatus[x], 0) : stats.byStatus[s]) : 0

  return (
    <>
      <PageHeader
        title={t('employees.title')}
        description={t(approver ? 'employees.subtitleApprove' : 'employees.subtitleManage', {
          days: APPROVAL_WORKDAYS,
        })}
        actions={
          manager && (
            <Button onClick={() => setForm({ open: true, employee: null })}>
              <UserPlus />
              {t('employees.add')}
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={(v) => setParam('tab', v)}>
          <TabsList>
            {TABS.map((s) => (
              <TabsTrigger key={s} value={s} className="gap-2">
                {t(`employees.tabs.${s}`)}
                {count(s) > 0 && (
                  <span
                    className={cn(
                      'min-w-5 rounded-full px-1.5 text-xs leading-5 font-semibold',
                      // Markazga — kutayotganlar ajralib tursin; adminga — tuzatilishi kerak bo'lganlar
                      (approver && s === 'PENDING') || (manager && s === 'REJECTED')
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-primary/10 text-primary',
                    )}
                  >
                    {count(s)}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {approver ? (
          <FilterPopover activeCount={activeFilters} onReset={resetFilters}>
            <FilterField label={t('employees.columns.employee')}>{(id) => searchInput(id)}</FilterField>
            <FilterField label={t('employees.columns.organization')}>
              {(id) => (
                <SearchSelect
                  labelledBy={id}
                  value={organizationId}
                  onChange={(v) => setParam('org', v)}
                  options={(organizations ?? []).map((o) => ({ value: o.id, label: o.name }))}
                  loading={orgsPending}
                  placeholder={t('filters.allOrganizations')}
                  searchPlaceholder={t('filters.searchOrganization')}
                  emptyText={t('common.noData')}
                  clearLabel={t('filters.clear')}
                />
              )}
            </FilterField>
          </FilterPopover>
        ) : (
          // Tashkilot admini faqat o'z xodimlarini ko'radi — tashkilot filtri yo'q, qidiruv ochiq turadi
          <div className="w-full sm:w-72">{searchInput()}</div>
        )}
      </div>

      {isPending ? (
        <Card className="py-0">
          <TableSkeleton rows={5} />
        </Card>
      ) : !data?.length ? (
        <EmptyState
          icon={Users}
          title={t(q || activeFilters ? 'common.noData' : `employees.empty.${tab}`)}
          description={!q && !activeFilters && manager && tab === 'ALL' ? t('employees.emptyHint') : undefined}
        />
      ) : (
        <Card className="gap-0 py-0">
          <Table className={isFetching ? 'opacity-60 transition-opacity' : undefined}>
            <TableHeader>
              <TableRow>
                <TableHead>{t('employees.columns.employee')}</TableHead>
                {approver && (
                  <TableHead className="hidden lg:table-cell">{t('employees.columns.organization')}</TableHead>
                )}
                <TableHead className="hidden md:table-cell">{t('employees.fields.username')}</TableHead>
                <TableHead className="hidden xl:table-cell">{t('employees.columns.contacts')}</TableHead>
                <TableHead>{t('employees.columns.status')}</TableHead>
                <TableHead className="hidden sm:table-cell">{t('employees.columns.date')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((e) => (
                <TableRow key={e.id} className="cursor-pointer" onClick={() => setSelected(e)}>
                  <TableCell className="align-top whitespace-normal">
                    <button
                      type="button"
                      className="text-left font-medium hover:underline"
                      onClick={(ev) => {
                        ev.stopPropagation()
                        setSelected(e)
                      }}
                    >
                      {e.fullName}
                    </button>
                    <p className="text-xs text-muted-foreground">{e.position}</p>
                  </TableCell>
                  {approver && (
                    <TableCell className="hidden max-w-56 align-top whitespace-normal lg:table-cell">
                      {e.organization.name}
                    </TableCell>
                  )}
                  <TableCell className="hidden align-top font-mono text-sm md:table-cell">{e.username}</TableCell>
                  <TableCell className="hidden align-top text-sm xl:table-cell">
                    <p>{e.phone}</p>
                    <p className="text-xs text-muted-foreground">{e.email}</p>
                  </TableCell>
                  <TableCell className="align-top">
                    <EmployeeStatusBadge status={e.status} />
                  </TableCell>
                  <TableCell className="hidden align-top sm:table-cell">
                    {e.status === 'PENDING' ? (
                      <DeadlineChip info={employeeDeadline(e)} />
                    ) : (
                      <span className="text-sm text-muted-foreground">{formatDate(e.decidedAt ?? e.submittedAt)}</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <EmployeeSheet
        employee={selected}
        onClose={() => setSelected(null)}
        onChanged={setSelected}
        onEdit={(employee) => {
          // Ikki modal ustma-ust turmasin: panel yopiladi, saqlangach yangi holat bilan qayta ochiladi
          setSelected(null)
          setForm({ open: true, employee })
        }}
      />
      <EmployeeFormDialog
        open={form.open}
        employee={form.employee}
        onClose={() => setForm((f) => ({ ...f, open: false }))}
        onSaved={(saved) => {
          // Yangi xodim — qaysi tabda turgan bo'lsa ham ko'rinsin
          if (!form.employee) setParam('tab', 'PENDING')
          setSelected(form.employee ? saved : null)
        }}
      />
    </>
  )
}
