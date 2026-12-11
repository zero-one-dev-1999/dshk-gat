import { Download, FileQuestion, LoaderCircle } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/Components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/Components/ui/dialog'

interface BlobPreviewDialogProps {
  open: boolean
  title: string
  description: string
  /** Matnli fayllar oldindan o'qilgan (`text`), qolganlari blob ko'rinishida */
  content: { blob: Blob; text: string | null } | undefined
  isPending: boolean
  isError: boolean
  onClose: () => void
  onDownload: () => void
  downloading: boolean
}

/**
 * PDF, rasm va matnni yuklab olmasdan ko'rish. Boshqa turlar — yuklab olish taklif qilinadi.
 * Ma'lumotni qayerdan olish chaqiruvchining ishi: ariza fayli, xodim hujjati va h.k.
 */
export default function BlobPreviewDialog({
  open,
  title,
  description,
  content,
  isPending,
  isError,
  onClose,
  onDownload,
  downloading,
}: BlobPreviewDialogProps) {
  const { t } = useTranslation()

  // Brauzer xotirasi bo'shatilsin: fayl almashganda yoki dialog yopilganda eski URL bekor qilinadi
  const url = useMemo(() => (content && !content.text ? URL.createObjectURL(content.blob) : null), [content])
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])

  const type = content?.blob.type ?? ''
  const body = isPending ? (
    <div className="flex h-[60vh] items-center justify-center">
      <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
    </div>
  ) : isError || !content ? (
    <Unsupported text={t('files.previewFailed')} />
  ) : content.text !== null ? (
    <pre className="h-[60vh] overflow-auto rounded-md bg-muted p-4 text-sm whitespace-pre-wrap">{content.text}</pre>
  ) : url && type === 'application/pdf' ? (
    <iframe src={url} title={title} className="h-[70vh] w-full rounded-md border" />
  ) : url && type.startsWith('image/') ? (
    <div className="flex h-[70vh] items-center justify-center overflow-auto rounded-md bg-muted">
      <img src={url} alt={title} className="max-h-full max-w-full object-contain" />
    </div>
  ) : (
    <Unsupported text={t('files.previewUnsupported')} />
  )

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-4xl">
        {open && (
          <>
            <DialogHeader>
              <DialogTitle className="truncate pr-6">{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </DialogHeader>
            {body}
            <DialogFooter>
              <Button variant="outline" onClick={onDownload} disabled={downloading}>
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
