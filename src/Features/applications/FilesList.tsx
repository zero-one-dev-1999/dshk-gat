import { Download, Eye, FileText, FileX2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { Application, ApplicationFile } from '@/Api/applications/types'
import { FILE_KINDS } from '@/Api/applications/types'
import { Button } from '@/Components/ui/button'
import { formatBytes } from '@/Lib/format'

import FilePreviewDialog from './FilePreviewDialog'
import { useDownloadFile } from './useDownloadFile'

/** Faqat ko'rish: har bir majburiy fayl turi — yuklangan fayl yoki "yuklanmagan" */
export default function FilesList({ app }: { app: Application }) {
  const { t } = useTranslation()
  const download = useDownloadFile(app.id)
  const [preview, setPreview] = useState<ApplicationFile | null>(null)
  return (
    <>
      <ul className="divide-y">
        {FILE_KINDS.map((kind) => {
          const file = app.files.find((f) => f.kind === kind)
          return (
            <li key={kind} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              {file ? (
                <FileText className="size-5 shrink-0 text-primary" />
              ) : (
                <FileX2 className="size-5 shrink-0 text-muted-foreground" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{t(`fileKinds.${kind}`)}</p>
                {file ? (
                  <button
                    type="button"
                    onClick={() => setPreview(file)}
                    className="block max-w-full truncate text-left text-sm font-medium hover:text-primary hover:underline"
                  >
                    {file.name}
                  </button>
                ) : (
                  <p className="text-sm text-muted-foreground">{t('wizard.files.missing')}</p>
                )}
              </div>
              {file && (
                <>
                  <span className="text-xs whitespace-nowrap text-muted-foreground">{formatBytes(file.size)}</span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t('files.preview')}
                    title={t('files.preview')}
                    onClick={() => setPreview(file)}
                  >
                    <Eye />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t('wizard.files.download')}
                    title={t('wizard.files.download')}
                    onClick={() => download.mutate(file)}
                  >
                    <Download />
                  </Button>
                </>
              )}
            </li>
          )
        })}
      </ul>
      <FilePreviewDialog applicationId={app.id} file={preview} onClose={() => setPreview(null)} />
    </>
  )
}
