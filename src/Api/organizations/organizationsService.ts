import { axiosInstance } from '@/Api/axiosInstance'
import {
  ORGANIZATIONS_URL,
  organizationAdminUrl,
  organizationBlockUrl,
  organizationUnblockUrl,
  organizationUrl,
} from '@/Api/urls'

import type {
  AdminReplaceInput,
  Organization,
  OrganizationCreateInput,
  OrganizationFields,
  OrganizationListParams,
} from './types'

/** Nom bo'yicha tartiblangan; filtrlar (tashkilot tanlash) ham shundan foydalanadi */
export const getOrganizationsFn = async (params: OrganizationListParams): Promise<Organization[]> =>
  (await axiosInstance.get<Organization[]>(ORGANIZATIONS_URL, { params })).data

export const getOrganizationFn = async (id: string): Promise<Organization> =>
  (await axiosInstance.get<Organization>(organizationUrl(id))).data

/** Maydon xatolari formaning o'zida ko'rsatiladi */
export const createOrganizationFn = async (input: OrganizationCreateInput): Promise<Organization> =>
  (await axiosInstance.post<Organization>(ORGANIZATIONS_URL, input, { skipErrorModal: true })).data

export const updateOrganizationFn = async (id: string, input: OrganizationFields): Promise<Organization> =>
  (await axiosInstance.patch<Organization>(organizationUrl(id), input, { skipErrorModal: true })).data

export const blockOrganizationFn = async (id: string, reason: string): Promise<Organization> =>
  (await axiosInstance.post<Organization>(organizationBlockUrl(id), { reason }, { skipErrorModal: true })).data

export const unblockOrganizationFn = async (id: string): Promise<Organization> =>
  (await axiosInstance.post<Organization>(organizationUnblockUrl(id), {}, { skipErrorModal: true })).data

/** Tashkilot xati bilan birga multipart */
export async function replaceOrganizationAdminFn(id: string, input: AdminReplaceInput): Promise<Organization> {
  const form = new FormData()
  form.append('mode', input.mode)
  form.append('letter', input.letter)
  if (input.mode === 'EXISTING') form.append('employeeId', input.employeeId)
  else {
    for (const key of ['fullName', 'position', 'phone', 'email', 'username', 'password'] as const) {
      form.append(key, input[key])
    }
  }
  return (await axiosInstance.post<Organization>(organizationAdminUrl(id), form, { skipErrorModal: true })).data
}
