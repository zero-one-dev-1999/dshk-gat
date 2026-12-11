import type { TFunction } from 'i18next'

import type { ParsedApiError } from '@/Api/apiError'

/** Xato matni kod bo'yicha tarjimadan olinadi; tarjimasi yo'q kodda server matni, u ham bo'lmasa umumiy matn */
export function errorMessage(t: TFunction, error: ParsedApiError): string {
  if (error.status === null) return t('errors.NETWORK')
  const fallback = error.detail ?? t('errors.UNKNOWN')
  return error.code ? t(`errors.${error.code}`, { defaultValue: fallback }) : fallback
}
