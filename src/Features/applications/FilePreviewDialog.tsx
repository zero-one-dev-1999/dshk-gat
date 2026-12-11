import { Download, FileQuestion, LoaderCircle } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import type { ApplicationFile } from '@/Api/applications/types'
import { useApplicationFileContent } from '@/Api/applications/useApplications'
import { Button } from '@/Components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/Components/ui/dialog'
import { formatBytes } from '@/Lib/format'

import { useDownloadFile } from './useDownloadFile'

interface FilePreviewDialogProps {
  applicationId: string
  file: ApplicationFile | null
  onClose: () => void
}

/** PDF, rasm va matnni yuklab olmasdan ko'rish. Boshqa turlar — yuklab olish taklif qilinadi */
export default function FilePreviewDialog({ applicationId, file, onClose }: FilePreviewDialogProps) {
  const { t } = useTranslation()
  const download = useDownloadFile(applicationId)
  const { data, isPending, isError } = useApplicationFileContent(applicationId, file?.id)

  // Brauzer xotirasi bo'shatilsin: fayl almashganda yoki dialog yopilganda eski URL bekor qilinadi
  const url = useMemo(() => (data && !data.text ? URL.createObjectURL(data.blob) : null), [data])
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])

  const type = data?.blob.type ?? ''
  const body = isPending ? (
    <div className="flex h-[60vh] items-center justify-center">
      <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
    </div>
  ) : isError || !data ? (
    <Unsupported text={t('files.previewFailed')} />
  ) : data.text !== null ? (
    <pre className="h-[60vh] overflow-auto rounded-md bg-muted p-4 text-sm whitespace-pre-wrap">{data.text}</pre>
  ) : url && type === 'application/pdf' ? (
    <iframe src={url} title={file?.name} className="h-[70vh] w-full rounded-md border" />
  ) : url && type.startsWith('image/') ? (
    <div className="flex h-[70vh] items-center justify-center overflow-auto rounded-md bg-muted">
      <img src={url} alt={file?.name} className="max-h-full max-w-full object-contain" />
    </div>
  ) : (
    <Unsupported text={t('files.previewUnsupported')} />
  )

  return (
    <Dialog open={!!file} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl">
        {file && (
          <>
            <DialogHeader>
              <DialogTitle className="truncate pr-6">{file.name}</DialogTitle>
              <DialogDescription>
                {t(`fileKinds.${file.kind}`)} · {formatBytes(file.size)}
              </DialogDescription>
            </DialogHeader>
            {body}
            <DialogFooter>
              <Button variant="outline" onClick={() => download.mutate(file)} disabled={download.isPending}>
                <Download />
                {t('wizard.files.download')}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Unsupported({ text }: { text: string }) {
  return (
    <div className="flex h-48 flex-col items-center justify-center gap-3 rounded-md bg-muted text-center">
      <FileQuestion className="size-8 text-muted-foreground" />
      <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
    </div>
  )
}
