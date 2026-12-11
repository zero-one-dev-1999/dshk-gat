import { axiosInstance } from '@/Api/axiosInstance'
import { EMPLOYEES_STATS_URL, EMPLOYEES_URL, employeeDecisionUrl, employeeDocumentUrl, employeeUrl } from '@/Api/urls'

import type {
  Employee,
  EmployeeDecisionInput,
  EmployeeInput,
  EmployeeListParams,
  EmployeeStats,
  EmployeeStatsParams,
} from './types'

export const getEmployeesFn = async (params: EmployeeListParams): Promise<Employee[]> =>
  (await axiosInstance.get<Employee[]>(EMPLOYEES_URL, { params })).data

export const getEmployeeStatsFn = async (params: EmployeeStatsParams): Promise<EmployeeStats> =>
  (await axiosInstance.get<EmployeeStats>(EMPLOYEES_STATS_URL, { params })).data

/** Ma'lumot va vakolat hujjati bitta so'rovda — hujjatsiz ariza Markazga bormasin */
function toForm(input: EmployeeInput): FormData {
  const form = new FormData()
  for (const key of ['fullName', 'position', 'phone', 'email', 'username', 'password'] as const) {
    const value = input[key]
    if (value) form.append(key, value)
  }
  if (input.document) form.append('document', input.document)
  return form
}

/** Maydon xatolari formaning o'zida ko'rsatiladi */
export const createEmployeeFn = async (input: EmployeeInput): Promise<Employee> =>
  (await axiosInstance.post<Employee>(EMPLOYEES_URL, toForm(input), { skipErrorModal: true })).data

/** Tuzatib Markazga qayta yuborish */
export const updateEmployeeFn = async (id: string, input: EmployeeInput): Promise<Employee> =>
  (await axiosInstance.put<Employee>(employeeUrl(id), toForm(input), { skipErrorModal: true })).data

export const decideEmployeeFn = async (id: string, body: EmployeeDecisionInput): Promise<Employee> =>
  (await axiosInstance.post<Employee>(employeeDecisionUrl(id), body, { skipErrorModal: true })).data

export const downloadEmployeeDocumentFn = async (id: string): Promise<Blob> =>
  (await axiosInstance.get<Blob>(employeeDocumentUrl(id), { responseType: 'blob' })).data
