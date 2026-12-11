import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  applicationActionFn,
  createApplicationFn,
  deleteApplicationFileFn,
  deleteApplicationFn,
  downloadApplicationFileFn,
  getApplicationFn,
  getApplicationsFn,
  getApplicationStatsFn,
  updateApplicationFn,
  uploadApplicationFileFn,
} from './applicationsService'
import type {
  Application,
  ApplicationActionInput,
  ApplicationDraftInput,
  ApplicationListParams,
  FileKind,
} from './types'

export const APPLICATIONS_QUERY_KEY = ['applications'] as const
const listKey = (params: ApplicationListParams) => [...APPLICATIONS_QUERY_KEY, 'list', params] as const
const detailKey = (id: string) => [...APPLICATIONS_QUERY_KEY, 'detail', id] as const
const STATS_KEY = [...APPLICATIONS_QUERY_KEY, 'stats'] as const

export const useApplications = (params: ApplicationListParams) =>
  useQuery({
    queryKey: listKey(params),
    queryFn: () => getApplicationsFn(params),
    // Filtr o'zgarganda jadval bo'shab qolmasin
    placeholderData: keepPreviousData,
  })

/** Navbat hisoblagichlari: menyu va bosh sahifa. Boshqa xodim ham ishlayotgani uchun vaqti-vaqti bilan yangilanadi */
export const useApplicationStats = (enabled = true) =>
  useQuery({ queryKey: STATS_KEY, queryFn: getApplicationStatsFn, enabled, refetchInterval: 60_000 })

export const useApplication = (id: string | undefined) =>
  useQuery({
    queryKey: detailKey(id ?? ''),
    queryFn: () => getApplicationFn(id!),
    enabled: !!id,
  })

/** Server qaytargan yangi holatni keshga yozadi va ro'yxatlarni eskirgan deb belgilaydi */
function useSyncApplication() {
  const queryClient = useQueryClient()
  return (app: Application) => {
    queryClient.setQueryData(detailKey(app.id), app)
    void queryClient.invalidateQueries({ queryKey: [...APPLICATIONS_QUERY_KEY, 'list'] })
    void queryClient.invalidateQueries({ queryKey: STATS_KEY })
  }
}

export const useCreateApplication = () => {
  const sync = useSyncApplication()
  return useMutation({ mutationFn: (body: ApplicationDraftInput) => createApplicationFn(body), onSuccess: sync })
}

export const useUpdateApplication = (id: string) => {
  const sync = useSyncApplication()
  return useMutation({ mutationFn: (body: ApplicationDraftInput) => updateApplicationFn(id, body), onSuccess: sync })
}

export const useApplicationAction = (id: string) => {
  const sync = useSyncApplication()
  return useMutation({ mutationFn: (body: ApplicationActionInput) => applicationActionFn(id, body), onSuccess: sync })
}

export const useDeleteApplication = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteApplicationFn(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: detailKey(id) })
      void queryClient.invalidateQueries({ queryKey: [...APPLICATIONS_QUERY_KEY, 'list'] })
      void queryClient.invalidateQueries({ queryKey: STATS_KEY })
    },
  })
}

/**
 * Faylni brauzerda ko'rish uchun. Matnli fayl o'qib qaytariladi; qolganini (PDF, rasm) komponent
 * object URL orqali ko'rsatadi. Yuklangan fayl o'zgarmaydi — qayta so'ralmaydi.
 */
export const useApplicationFileContent = (applicationId: string, fileId: string | undefined) =>
  useQuery({
    queryKey: [...APPLICATIONS_QUERY_KEY, 'file', applicationId, fileId],
    queryFn: async () => {
      const blob = await downloadApplicationFileFn(applicationId, fileId!)
      return { blob, text: blob.type.startsWith('text/') ? await blob.text() : null }
    },
    enabled: !!fileId,
    staleTime: Infinity,
  })

/** Fayl yuklangach ariza qayta o'qiladi — fayllar ro'yxati serverdagi holatga teng bo'lsin */
export const useUploadApplicationFile = (id: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ kind, file, onProgress }: { kind: FileKind; file: File; onProgress?: (p: number) => void }) =>
      uploadApplicationFileFn(id, kind, file, onProgress),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: detailKey(id) }),
  })
}

export const useDeleteApplicationFile = (id: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (fileId: string) => deleteApplicationFileFn(id, fileId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: detailKey(id) }),
  })
}
