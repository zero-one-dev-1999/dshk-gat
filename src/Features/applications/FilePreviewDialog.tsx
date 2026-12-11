import { useTranslation } from 'react-i18next'

import type { ApplicationFile } from '@/Api/applications/types'
import { useApplicationFileContent } from '@/Api/applications/useApplications'
import BlobPreviewDialog from '@/Components/common/BlobPreviewDialog'
import { formatBytes } from '@/Lib/format'

import { useDownloadFile } from './useDownloadFile'

interface FilePreviewDialogProps {
  applicationId: string
  file: ApplicationFile | null
  onClose: () => void
}

export default function FilePreviewDialog({ applicationId, file, onClose }: FilePreviewDialogProps) {
  const { t } = useTranslation()
  const download = useDownloadFile(applicationId)
  const { data, isPending, isError } = useApplicationFileContent(applicationId, file?.id)

  return (
    <BlobPreviewDialog
      open={!!file}
      title={file?.name ?? ''}
      description={file ? `${t(`fileKinds.${file.kind}`)} · ${formatBytes(file.size)}` : ''}
      content={data}
      isPending={isPending}
      isError={isError}
      onClose={onClose}
      onDownload={() => file && download.mutate(file)}
      downloading={download.isPending}
    />
  )
}
