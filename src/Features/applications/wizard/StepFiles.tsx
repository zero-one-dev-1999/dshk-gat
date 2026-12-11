import { useTranslation } from 'react-i18next'

import type { Application } from '@/Api/applications/types'
import { FILE_KINDS } from '@/Api/applications/types'
import { Button } from '@/Components/ui/button'
import { Card, CardContent, CardFooter } from '@/Components/ui/card'

import FileSlot from './FileSlot'

interface StepFilesProps {
  app: Application
  onBack: () => void
  onNext: () => void
}

/** Fayllar tanlanishi bilan yuklanadi — "Keyingi" faqat o'tish; yetishmagani 4-qadamda ko'rsatiladi */
export default function StepFiles({ app, onBack, onNext }: StepFilesProps) {
  const { t } = useTranslation()
  const uploaded = FILE_KINDS.filter((k) => app.files.some((f) => f.kind === k)).length

  return (
    <Card>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {t('wizard.files.intro', { done: uploaded, total: FILE_KINDS.length })}
        </p>
        {FILE_KINDS.map((kind) => (
          <FileSlot key={kind} applicationId={app.id} kind={kind} file={app.files.find((f) => f.kind === kind)} />
        ))}
      </CardContent>
      <CardFooter className="justify-between border-t">
        <Button variant="ghost" onClick={onBack}>
          {t('wizard.back')}
        </Button>
        <Button onClick={onNext}>{t('wizard.next')}</Button>
      </CardFooter>
    </Card>
  )
}
