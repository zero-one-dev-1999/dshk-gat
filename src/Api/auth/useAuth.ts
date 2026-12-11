import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { getAccessFn, getMeFn, loginFn, logoutFn } from './authService'
import { tokenStorage } from './tokenStorage'
import type { LoginRequest } from './types'

export const ME_QUERY_KEY = ['me'] as const
export const ACCESS_QUERY_KEY = ['me', 'access'] as const

const STALE = 5 * 60_000

export function useMe() {
  // Token cookie'da (React tashqarisida) — kompilyator uni bir marta hisoblab, eskirgan qiymatni saqlab qolmasin
  'use no memo'
  return useQuery({ queryKey: ME_QUERY_KEY, queryFn: tokenStorage.getAccess() ? getMeFn : skipToken, staleTime: STALE })
}

export function useAccess() {
  // Token cookie'da (React tashqarisida) — kompilyator uni bir marta hisoblab, eskirgan qiymatni saqlab qolmasin
  'use no memo'
  return useQuery({
    queryKey: ACCESS_QUERY_KEY,
    queryFn: tokenStorage.getAccess() ? getAccessFn : skipToken,
    staleTime: STALE,
  })
}

export const useLogin = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: LoginRequest) => loginFn(body),
    onSuccess: (tokens) => {
      queryClient.clear()
      tokenStorage.set(tokens.accessToken, tokens.refreshToken)
    },
  })
}

export const useLogout = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => logoutFn(tokenStorage.getRefresh()).catch(() => undefined),
    onSettled: () => {
      tokenStorage.clear()
      // Keyingi foydalanuvchiga oldingi ma'lumot qolmasin
      queryClient.clear()
    },
  })
}
