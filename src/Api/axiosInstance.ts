/**
 * Yagona axios instance.
 *  - Authorization va Accept-Language sarlavhalarini qo'yadi;
 *  - 401 da tokenni bir marta yangilab, so'rovni qayta yuboradi (bir vaqtdagi 401'lar bitta
 *    refresh promise'ni bo'lishadi);
 *  - refresh rad etilsa sessiya tozalanadi va /sign-in ga yo'naltiriladi;
 *  - boshqa xatolarda global xato modali ochiladi (skipErrorModal yoki bekor qilingan so'rov bundan mustasno).
 *
 * Backend yo'q: dev va demo'da so'rovlarni MSW (src/Mocks) ushlaydi. Haqiqiy backend ulanganda
 * faqat VITE_API_URL va VITE_USE_MOCKS=false o'zgaradi.
 */
import axios, { AxiosError, isCancel, type InternalAxiosRequestConfig } from 'axios'

import { parseApiError } from '@/Api/apiError'
import { tokenStorage } from '@/Api/auth/tokenStorage'
import { AUTH_REFRESH_URL, AUTH_URLS } from '@/Api/urls'
import { apiLanguage } from '@/Lib/apiLanguage'
import { useErrorModalStore } from '@/Store/useErrorModalStore'

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Xatoni chaqiruvchi o'zi ko'rsatadi (masalan, forma maydoni ostida) */
    skipErrorModal?: boolean
  }
}

export const API_BASE_URL = `${import.meta.env.VITE_API_URL ?? ''}/api`

export const axiosInstance = axios.create({ baseURL: API_BASE_URL })

axiosInstance.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess()
  if (token) config.headers.Authorization = `Bearer ${token}`
  config.headers['Accept-Language'] = apiLanguage()
  return config
})

let refreshPromise: Promise<string> | null = null

async function refreshAccessToken(): Promise<string> {
  const refreshToken = tokenStorage.getRefresh()
  if (!refreshToken) throw new Error('NO_REFRESH_TOKEN')
  // Interceptor'lar aylanib qolmasligi uchun toza axios bilan
  const { data } = await axios.post<{ accessToken: string; refreshToken: string }>(
    `${API_BASE_URL}${AUTH_REFRESH_URL}`,
    { refreshToken },
  )
  tokenStorage.set(data.accessToken, data.refreshToken)
  return data.accessToken
}

export function redirectToSignIn() {
  tokenStorage.clear()
  if (location.pathname !== '/sign-in') {
    const from = encodeURIComponent(location.pathname + location.search)
    location.assign(`/sign-in?from=${from}`)
  }
}

const isAuthUrl = (url = '') => AUTH_URLS.some((u) => url.endsWith(u))

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (isCancel(error)) return Promise.reject(error)
    const config = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined

    if (error.response?.status === 401 && config && !config._retried && !isAuthUrl(config.url)) {
      config._retried = true
      try {
        refreshPromise ??= refreshAccessToken().finally(() => (refreshPromise = null))
        const token = await refreshPromise
        config.headers.Authorization = `Bearer ${token}`
        return axiosInstance(config)
      } catch {
        redirectToSignIn()
        return Promise.reject(error)
      }
    }

    if (!config?.skipErrorModal && !(error.response?.status === 401 && isAuthUrl(config?.url))) {
      useErrorModalStore.getState().open(parseApiError(error))
    }
    return Promise.reject(error)
  },
)
