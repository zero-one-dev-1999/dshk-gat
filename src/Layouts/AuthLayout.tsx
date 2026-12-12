import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router'

import LanguageSwitcher from '@/Components/common/LanguageSwitcher'
import Brand from '@/Components/organisms/sidebar/Brand'
import ProcessTimeline from '@/Features/process/ProcessTimeline'

import CityPlanBackdrop from './auth/CityPlanBackdrop'

/** Butun sahifa bitta ekranga sig'adi: tashqi scroll yo'q, kerak bo'lsa faqat forma ustuni ichida */
export default function AuthLayout() {
  const { t } = useTranslation()
  return (
    <div className="grid h-svh overflow-hidden lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <aside className="relative hidden overflow-hidden bg-sidebar text-sidebar-foreground lg:block">
        <CityPlanBackdrop />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-12">
          <Brand />
          <div className="max-w-md space-y-4">
            <h1 className="text-4xl leading-tight font-semibold tracking-tight">{t('app.fullName')}</h1>
            <p className="text-lg text-sidebar-muted">{t('app.tagline')}</p>
          </div>
          <div className="space-y-8">
            <div className="max-w-xl">
              <ProcessTimeline />
            </div>
            <p className="text-xs text-sidebar-muted">© 2026 {t('app.name')}</p>
          </div>
        </div>
      </aside>

      <main className="flex min-h-0 flex-col">
        <div className="flex items-center justify-between p-4 lg:justify-end">
          {/* Mobilda chap panel yo'q — brend shu yerda */}
          <div className="rounded-lg bg-sidebar p-1.5 pr-3 lg:hidden">
            <Brand compact />
          </div>
          <LanguageSwitcher />
        </div>
        {/*
          items-center bu yerda ishlatilmaydi: kontent balanddan oshsa, u tepaga ham "toshib" ketadi va
          yuqori qismiga skroll qilib bo'lmaydi. m-auto esa joy bo'lsa o'rtalaydi, bo'lmasa tepadan boshlaydi.
        */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pb-10">
          <div className="m-auto flex w-full justify-center">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  )
}
