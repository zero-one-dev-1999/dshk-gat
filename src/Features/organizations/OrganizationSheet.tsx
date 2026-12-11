import { Ban, LockOpen, Pencil, ShieldAlert, UserCog, Users } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import type { Organization } from '@/Api/organizations/types'
import { Alert, AlertDescription, AlertTitle } from '@/Components/ui/alert'
import { Button } from '@/Components/ui/button'
import { Separator } from '@/Components/ui/separator'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/Components/ui/sheet'
import { useLookups } from '@/Features/applications/useLookups'
import { formatDate, formatDateTime } from '@/Lib/format'
import { paths } from '@/Routes/paths'

import BlockOrganizationDialog from './BlockOrganizationDialog'
import OrganizationStatusBadge from './OrganizationStatusBadge'
import ReplaceAdminDialog from './ReplaceAdminDialog'

interface OrganizationSheetProps {
  organization: Organization | null
  onClose: () => void
  onEdit: (organization: Organization) => void
  /** Bloklash yoki admin almashtirilgach panel yangi holatni ko'rsatsin */
  onChanged: (organization: Organization) => void
}

export default function OrganizationSheet({ organization, onClose, onEdit, onChanged }: OrganizationSheetProps) {
  return (
    <Sheet open={!!organization} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
        {organization && (
          <OrganizationDetails
            key={organization.id}
            organization={organization}
            onEdit={onEdit}
            onChanged={onChanged}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

function OrganizationDetails({
  organization: o,
  onEdit,
  onChanged,
}: Omit<OrganizationSheetProps, 'onClose'> & { organization: Organization }) {
  const { t } = useTranslation()
  const { soatoName } = useLookups()
  const [dialog, setDialog] = useState<'block' | 'admin' | null>(null)
  const blocked = o.status === 'BLOCKED'

  return (
    <>
      <SheetHeader className="border-b pr-10">
        <SheetTitle className="text-lg">{o.name}</SheetTitle>
        <SheetDescription className="font-mono">
          {t('organizations.fields.tin')}: {o.tin ?? '—'}
        </SheetDescription>
        <div className="pt-1">
          <OrganizationStatusBadge status={o.status} />
        </div>
      </SheetHeader>

      <div className="grid gap-5 p-4">
        {blocked && (
          <Alert variant="destructive">
            <ShieldAlert />
            <AlertTitle>
              {t('organizations.blockedSince', { date: formatDateTime(o.blockedAt) })}
              {o.blockedBy && ` · ${o.blockedBy.fullName}`}
            </AlertTitle>
            <AlertDescription>{o.blockReason}</AlertDescription>
          </Alert>
        )}

        <dl className="grid gap-3 text-sm">
          <Row label={t('organizations.fields.soatoCode')}>{o.soatoCode ? soatoName(o.soatoCode) : '—'}</Row>
          <Row label={t('organizations.fields.address')}>{o.address}</Row>
          <Row label={t('organizations.fields.phone')}>{o.phone}</Row>
          <Row label={t('organizations.fields.createdAt')}>{formatDate(o.createdAt)}</Row>
        </dl>

        <div className="grid grid-cols-2 gap-3">
          <Link
            to={`${paths.employees}?tab=ALL&org=${o.id}`}
            className="rounded-lg border p-3 transition-colors hover:border-primary hover:bg-accent"
          >
            <p className="text-2xl font-semibold">{o.employeeCount}</p>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Users className="size-3.5" />
              {t('organizations.columns.employees')}
            </p>
          </Link>
          <div className="rounded-lg border p-3">
            <p className="text-2xl font-semibold">{o.applicationCount}</p>
            <p className="text-xs text-muted-foreground">{t('organizations.columns.applications')}</p>
          </div>
        </div>

        <Separator />

        <div className="grid gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">{t('organizations.columns.admin')}</p>
            <Button variant="outline" size="sm" onClick={() => setDialog('admin')}>
              <UserCog />
              {t('organizations.replaceAdmin.open')}
            </Button>
          </div>
          {o.admin ? (
            <dl className="grid gap-3 rounded-lg border p-3 text-sm">
              <Row label={t('employees.fields.fullName')}>
                {o.admin.fullName}
                <span className="block text-xs text-muted-foreground">{o.admin.position}</span>
              </Row>
              <Row label={t('employees.fields.username')}>
                <span className="font-mono">{o.admin.username}</span>
              </Row>
              <Row label={t('employees.fields.phone')}>{o.admin.phone}</Row>
              <Row label={t('employees.fields.email')}>{o.admin.email}</Row>
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">{t('organizations.noAdmin')}</p>
          )}
        </div>
      </div>

      <SheetFooter className="flex-row border-t">
        <Button variant="outline" className="flex-1" onClick={() => onEdit(o)}>
          <Pencil />
          {t('organizations.edit')}
        </Button>
        <Button variant={blocked ? 'default' : 'destructive'} className="flex-1" onClick={() => setDialog('block')}>
          {blocked ? <LockOpen /> : <Ban />}
          {t(blocked ? 'organizations.unblock.open' : 'organizations.block.open')}
        </Button>
      </SheetFooter>

      <BlockOrganizationDialog
        organization={o}
        open={dialog === 'block'}
        onClose={() => setDialog(null)}
        onDone={onChanged}
      />
      <ReplaceAdminDialog
        organization={o}
        open={dialog === 'admin'}
        onClose={() => setDialog(null)}
        onDone={onChanged}
      />
    </>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  )
}
