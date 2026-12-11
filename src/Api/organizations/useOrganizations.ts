import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { APPLICATIONS_QUERY_KEY } from '@/Api/applications/useApplications'
import { EMPLOYEES_QUERY_KEY } from '@/Api/employees/useEmployees'

import {
  blockOrganizationFn,
  createOrganizationFn,
  getOrganizationsFn,
  replaceOrganizationAdminFn,
  unblockOrganizationFn,
  updateOrganizationFn,
} from './organizationsService'
import type { AdminReplaceInput, OrganizationCreateInput, OrganizationFields, OrganizationListParams } from './types'

export const ORGANIZATIONS_QUERY_KEY = ['organizations'] as const

/** `enabled` — ruxsati bor foydalanuvchida (filtrdagi tashkilot tanlovi) */
export const useOrganizations = (params: OrganizationListParams, enabled = true) =>
  useQuery({
    queryKey: [...ORGANIZATIONS_QUERY_KEY, params],
    queryFn: () => getOrganizationsFn(params),
    enabled,
    placeholderData: keepPreviousData,
  })

/**
 * Tashkilot o'zgarsa xodimlar (admin, bloklanganda kirish) va arizalar (BLOCKED holati, tashkilot nomi)
 * ham o'zgaradi — uchalasi qayta o'qiladi
 */
function useInvalidate() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all(
      [ORGANIZATIONS_QUERY_KEY, EMPLOYEES_QUERY_KEY, APPLICATIONS_QUERY_KEY].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
}

export const useCreateOrganization = () => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (input: OrganizationCreateInput) => createOrganizationFn(input),
    onSuccess: invalidate,
  })
}

export const useUpdateOrganization = (id: string) => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (input: OrganizationFields) => updateOrganizationFn(id, input),
    onSuccess: invalidate,
  })
}

export const useBlockOrganization = (id: string) => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (reason: string | null) =>
      reason === null ? unblockOrganizationFn(id) : blockOrganizationFn(id, reason),
    onSuccess: invalidate,
  })
}

export const useReplaceOrganizationAdmin = (id: string) => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (input: AdminReplaceInput) => replaceOrganizationAdminFn(id, input),
    onSuccess: invalidate,
  })
}
