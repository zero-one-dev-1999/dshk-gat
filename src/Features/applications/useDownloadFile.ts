import { useMutation } from '@tanstack/react-query'

import { downloadApplicationFileFn } from '@/Api/applications/applicationsService'
import type { ApplicationFile } from '@/Api/applications/types'
import { saveBlob } from '@/Lib/format'

export const useDownloadFile = (applicationId: string) =>
  useMutation({
    mutationFn: async (file: ApplicationFile) =>
      saveBlob(await downloadApplicationFileFn(applicationId, file.id), file.name),
  })
