import { axiosInstance } from '@/Api/axiosInstance'
import { AUTH_LOGIN_URL, AUTH_LOGOUT_URL, ME_ACCESS_URL, ME_URL } from '@/Api/urls'

import type { Access, LoginRequest, Me, TokenPair } from './types'

/** Login xatolari forma ostida ko'rsatiladi — global modal ochilmaydi */
export const loginFn = async (body: LoginRequest): Promise<TokenPair> =>
  (await axiosInstance.post<TokenPair>(AUTH_LOGIN_URL, body, { skipErrorModal: true })).data

export const logoutFn = async (refreshToken: string | null): Promise<void> => {
  await axiosInstance.post(AUTH_LOGOUT_URL, { refreshToken }, { skipErrorModal: true })
}

export const getMeFn = async (): Promise<Me> => (await axiosInstance.get<Me>(ME_URL)).data

export const getAccessFn = async (): Promise<Access> => (await axiosInstance.get<Access>(ME_ACCESS_URL)).data
