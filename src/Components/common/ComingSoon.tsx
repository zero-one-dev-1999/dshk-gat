import { Hourglass, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import EmptyState from './EmptyState'
import PageHeader from './PageHeader'

interface ComingSoonProps {
  /** Sarlavha tarjima kaliti */
  title: string
  /** `placeholder.*` dagi tavsif kaliti — bo'limda nima bo'lishi rejalashtirilgani */
  description: string
  icon?: LucideIcon
}

/** Keyingi bosqichlarda quriladigan bo'limlar — marshrut va ruxsat tekshiruvi hozirdan ishlaydi */
export default function ComingSoon({ title, description, icon = Hourglass }: ComingSoonProps) {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader title={t(title)} />
      <EmptyState icon={icon} title={t('placeholder.title')} description={t(description)} />
    </>
  )
}
