import type { OrganizationRef } from '@/Api/auth/types'
import { axiosInstance } from '@/Api/axiosInstance'
import { ORGANIZATIONS_URL } from '@/Api/urls'

import type { OrganizationListParams } from './types'

/** Filtrlar uchun qisqa ro'yxat (id, nom, tur) — nom bo'yicha tartiblangan */
export const getOrganizationsFn = async (params: OrganizationListParams): Promise<OrganizationRef[]> =>
  (await axiosInstance.get<OrganizationRef[]>(ORGANIZATIONS_URL, { params })).data
