import { axiosInstance } from '@/Api/axiosInstance'
import {
  APPLICATIONS_STATS_URL,
  APPLICATIONS_URL,
  applicationActionsUrl,
  applicationFilesUrl,
  applicationFileUrl,
  applicationUrl,
} from '@/Api/urls'

import type {
  Application,
  ApplicationActionInput,
  ApplicationDraftInput,
  ApplicationFile,
  ApplicationListItem,
  ApplicationListParams,
  ApplicationStats,
  FileKind,
  Page,
} from './types'

export const getApplicationsFn = async (params: ApplicationListParams): Promise<Page<ApplicationListItem>> =>
  (await axiosInstance.get<Page<ApplicationListItem>>(APPLICATIONS_URL, { params })).data

export const getApplicationStatsFn = async (): Promise<ApplicationStats> =>
  (await axiosInstance.get<ApplicationStats>(APPLICATIONS_STATS_URL)).data

/** 404 (yo'q yoki ko'rishga ruxsat yo'q) sahifaning o'zida ko'rsatiladi */
export const getApplicationFn = async (id: string): Promise<Application> =>
  (await axiosInstance.get<Application>(applicationUrl(id), { skipErrorModal: true })).data

export const createApplicationFn = async (body: ApplicationDraftInput): Promise<Application> =>
  (await axiosInstance.post<Application>(APPLICATIONS_URL, body)).data

export const updateApplicationFn = async (id: string, body: ApplicationDraftInput): Promise<Application> =>
  (await axiosInstance.patch<Application>(applicationUrl(id), body)).data

export const deleteApplicationFn = async (id: string): Promise<void> => {
  await axiosInstance.delete(applicationUrl(id))
}

/** Amal xatosi (masalan, yetishmayotgan maydonlar) dialog ichida ko'rsatiladi */
export const applicationActionFn = async (id: string, body: ApplicationActionInput): Promise<Application> =>
  (await axiosInstance.post<Application>(applicationActionsUrl(id), body, { skipErrorModal: true })).data

/** Fayl xatosi (tur, hajm) yuklash maydonining o'zida ko'rsatiladi */
export const uploadApplicationFileFn = async (
  id: string,
  kind: FileKind,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<ApplicationFile> => {
  const form = new FormData()
  form.append('kind', kind)
  form.append('file', file)
  const { data } = await axiosInstance.post<ApplicationFile>(applicationFilesUrl(id), form, {
    skipErrorModal: true,
    onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
  })
  return data
}

export const deleteApplicationFileFn = async (id: string, fileId: string): Promise<void> => {
  await axiosInstance.delete(applicationFileUrl(id, fileId))
}

export const downloadApplicationFileFn = async (id: string, fileId: string): Promise<Blob> =>
  (await axiosInstance.get<Blob>(applicationFileUrl(id, fileId), { responseType: 'blob' })).data
