import { FlaskConical, RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/Components/ui/accordion'
import { Badge } from '@/Components/ui/badge'
import { Button } from '@/Components/ui/button'
import { DEMO_ACCOUNT_IDS, SEED_USERS } from '@/Mocks/data/seed'
import { db } from '@/Mocks/db'

/** Har rolga bitta akkaunt, Markaz rollari birinchi */
const ACCOUNTS = DEMO_ACCOUNT_IDS.map((id) => SEED_USERS.find((u) => u.id === id)!)

/** Yopiq holda turadi — login formasi asosiy, demo ro'yxat sahifani cho'zmasin */
export default function DemoAccounts({ onPick }: { onPick: (username: string, password: string) => void }) {
  const { t } = useTranslation()

  const resetDemo = async () => {
    await db.reset()
    toast.success(t('auth.resetDemoDone'))
  }

  return (
    <Accordion type="single" collapsible className="rounded-lg border border-dashed bg-muted/40 px-4">
      <AccordionItem value="demo" className="border-none">
        <AccordionTrigger className="py-3 hover:no-underline">
          <span className="flex items-center gap-2">
            <FlaskConical className="size-4 text-primary" />
            {t('auth.demoTitle')}
            <Badge variant="secondary">{ACCOUNTS.length}</Badge>
          </span>
        </AccordionTrigger>
        <AccordionContent className="space-y-2">
          <p className="text-xs text-muted-foreground">{t('auth.demoHint')}</p>
          {/* minmax(0,1fr) — uzun nom qatorni kengaytirmasin, matn qisqartirilsin (aks holda login kesiladi) */}
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
            {ACCOUNTS.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => onPick(u.username, u.password)}
                  className="flex w-full items-center justify-between gap-3 rounded-md border bg-background px-3 py-1.5 text-left text-sm transition-colors hover:border-primary hover:bg-accent"
                >
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{t(`roles.${u.roles[0]}`)}</span>
                    <span className="text-muted-foreground"> · {u.fullName}</span>
                  </span>
                  <Badge variant="outline" className="shrink-0 font-mono">
                    {u.username}
                  </Badge>
                </button>
              </li>
            ))}
          </ul>
          <Button variant="ghost" size="xs" className="text-muted-foreground" onClick={resetDemo}>
            <RotateCcw />
            {t('auth.resetDemo')}
          </Button>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}
