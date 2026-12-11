import { CircleAlert, Download, FileCheck2, LoaderCircle, Trash2, Upload } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { apiErrorCode } from '@/Api/apiError'
import { acceptAttr, FILE_RULES, validateFile } from '@/Api/applications/submissionRules'
import type { ApplicationFile, FileKind } from '@/Api/applications/types'
import { useDeleteApplicationFile, useUploadApplicationFile } from '@/Api/applications/useApplications'
import { Button } from '@/Components/ui/button'
import { Progress } from '@/Components/ui/progress'
import { formatBytes, formatDateTime } from '@/Lib/format'
import { cn } from '@/Lib/utils'

import { useDownloadFile } from '../useDownloadFile'

interface FileSlotProps {
  applicationId: string
  kind: FileKind
  file?: ApplicationFile
}

/** Bitta majburiy fayl o'rni: tashlab qo'yish yoki tanlash, yuklash jarayoni, almashtirish, o'chirish */
export default function FileSlot({ applicationId, kind, file }: FileSlotProps) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const upload = useUploadApplicationFile(applicationId)
  const remove = useDeleteApplicationFile(applicationId)
  const download = useDownloadFile(applicationId)
  const rule = FILE_RULES[kind]
  const busy = upload.isPending || remove.isPending

  const errorText = (code: string) =>
    t(`fileErrors.${code}`, { extensions: rule.extensions.join(', '), max: rule.maxMb })

  const send = (picked: File | undefined) => {
    if (!picked) return
    setError(null)
    // Server ham tekshiradi; bu yerda — katta faylni behuda yubormaslik uchun
    const invalid = validateFile(kind, picked)
    if (invalid) return setError(errorText(invalid))
    setProgress(0)
    upload.mutate(
      { kind, file: picked, onProgress: setProgress },
      {
        onError: (e) => setError(errorText(apiErrorCode(e) ?? 'UPLOAD_FAILED')),
        onSettled: () => setProgress(null),
      },
    )
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    if (!busy) send(e.dataTransfer.files[0])
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
      className={cn(
        'rounded-xl border-2 p-4 transition-colors',
        file ? 'border-solid border-status-published/30 bg-status-published/5' : 'border-dashed',
        dragOver && 'border-primary bg-primary/5',
        error && 'border-destructive/50',
      )}
    >
      <input
        ref={inputRef}
        type="file"
        hidden
        accept={acceptAttr(kind)}
        onChange={(e) => {
          send(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <div className="flex flex-wrap items-start gap-4">
        <div
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-lg',
            file ? 'bg-status-published/15 text-status-published' : 'bg-muted text-muted-foreground',
          )}
        >
          {file ? <FileCheck2 className="size-5" /> : <Upload className="size-5" />}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-medium">
            {t(`fileKinds.${kind}`)} <span className="text-destructive">*</span>
          </p>
          {file ? (
            <p className="truncate text-sm">
              <span className="font-medium">{file.name}</span>
              <span className="text-muted-foreground">
                {' '}
                · {formatBytes(file.size)} · {formatDateTime(file.uploadedAt)}
              </span>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t('wizard.files.dropHint')} · {rule.extensions.join(', ').toUpperCase()} ·{' '}
              {t('wizard.files.maxSize', { max: rule.maxMb })}
            </p>
          )}
          {progress !== null && <Progress value={progress} className="mt-2 h-1.5" />}
          {error && (
            <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" />
              {error}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {file && (
            <>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('wizard.files.download')}
                onClick={() => download.mutate(file)}
              >
                <Download />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('wizard.files.remove')}
                disabled={busy}
                onClick={() => remove.mutate(file.id)}
              >
                <Trash2 />
              </Button>
            </>
          )}
          <Button
            variant={file ? 'outline' : 'default'}
            size="sm"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            {busy && <LoaderCircle className="animate-spin" />}
            {file ? t('wizard.files.replace') : t('wizard.files.choose')}
          </Button>
        </div>
      </div>
    </div>
  )
}
