/** Tashkilot qoidalari — forma ham, mock server ham shularni ishlatadi */
import { normalizePhone } from '@/Api/employees/employeeRules'

import type { OrganizationFields, OrganizationStatus } from './types'

/** STIR — 9 raqam */
export const isValidTin = (tin: string) => /^\d{9}$/.test(tin)

export type OrganizationFieldError = 'REQUIRED' | 'TOO_LONG' | 'INVALID_TIN' | 'INVALID_PHONE'

export function validateOrganization(
  input: Partial<OrganizationFields>,
): Partial<Record<keyof OrganizationFields, OrganizationFieldError>> {
  const errors: Partial<Record<keyof OrganizationFields, OrganizationFieldError>> = {}
  const text = (v: string | undefined) => (v ?? '').trim()

  for (const f of ['name', 'address'] as const) {
    if (!text(input[f])) errors[f] = 'REQUIRED'
    else if (text(input[f]).length > 300) errors[f] = 'TOO_LONG'
  }
  if (!text(input.tin)) errors.tin = 'REQUIRED'
  else if (!isValidTin(text(input.tin))) errors.tin = 'INVALID_TIN'
  if (!text(input.soatoCode)) errors.soatoCode = 'REQUIRED'
  if (!text(input.phone)) errors.phone = 'REQUIRED'
  else if (!normalizePhone(text(input.phone))) errors.phone = 'INVALID_PHONE'
  return errors
}

export const canBlock = (status: OrganizationStatus) => status === 'ACTIVE'
export const canUnblock = (status: OrganizationStatus) => status === 'BLOCKED'

/** Hudud filtri: viloyat tanlansa uning tuman va shaharlari ham kiradi (SOATO kodi prefiks) */
export const inSoato = (code: string | null, filter: string) => !!code && code.startsWith(filter)
