import { useQuery } from '@tanstack/react-query'

import { getOrganizationsFn } from './organizationsService'
import type { OrganizationListParams } from './types'

export const ORGANIZATIONS_QUERY_KEY = ['organizations'] as const

/** Tashkilotlar kam o'zgaradi; `enabled` — ruxsati bor foydalanuvchida va filtr ochilganda */
export const useOrganizations = (params: OrganizationListParams, enabled = true) =>
  useQuery({
    queryKey: [...ORGANIZATIONS_QUERY_KEY, params],
    queryFn: () => getOrganizationsFn(params),
    enabled,
    staleTime: 10 * 60_000,
  })
