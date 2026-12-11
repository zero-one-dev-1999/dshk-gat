/**
 * RFC 7807 (application/problem+json) xato javoblarini o'qish.
 * Mantiq matnga emas, `code` ga qarab quriladi; foydalanuvchiga kod tarjima jadvalidan ko'rsatiladi.
 */
import { isAxiosError } from 'axios'

export interface ProblemDetails {
  type?: string
  title?: string
  status: number
  detail?: string
  /** Mashina o'qiydigan xato kodi: INVALID_CREDENTIALS, VALIDATION_FAILED, ... */
  code?: string
  /** Maydon xatolari: { username: ['REQUIRED'] } */
  errors?: Record<string, string[]>
}

export interface ParsedApiError {
  status: number | null
  code: string | null
  detail: string | null
  fieldErrors: Record<string, string[]>
}

function problemOf(error: unknown): Partial<ProblemDetails> | null {
  if (!isAxiosError(error)) return null
  const data = error.response?.data
  return data && typeof data === 'object' ? (data as Partial<ProblemDetails>) : null
}

export function apiErrorStatus(error: unknown): number | null {
  return isAxiosError(error) ? (error.response?.status ?? null) : null
}

export function apiErrorCode(error: unknown): string | null {
  return problemOf(error)?.code ?? null
}

export function apiFieldErrors(error: unknown): Record<string, string[]> {
  return problemOf(error)?.errors ?? {}
}

export function parseApiError(error: unknown): ParsedApiError {
  const problem = problemOf(error)
  return {
    status: apiErrorStatus(error),
    code: problem?.code ?? null,
    detail: problem?.detail ?? null,
    fieldErrors: problem?.errors ?? {},
  }
}
