import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createEmployeeFn,
  decideEmployeeFn,
  downloadEmployeeDocumentFn,
  getEmployeesFn,
  getEmployeeStatsFn,
  updateEmployeeFn,
} from './employeesService'
import type { EmployeeDecisionInput, EmployeeInput, EmployeeListParams, EmployeeStatsParams } from './types'

export const EMPLOYEES_QUERY_KEY = ['employees'] as const

export const useEmployees = (params: EmployeeListParams) =>
  useQuery({
    queryKey: [...EMPLOYEES_QUERY_KEY, 'list', params],
    queryFn: () => getEmployeesFn(params),
    placeholderData: keepPreviousData,
  })

/** Tablar va menyu hisoblagichi. Boshqa xodim ham ishlayotgani uchun vaqti-vaqti bilan yangilanadi */
export const useEmployeeStats = (params: EmployeeStatsParams = {}, enabled = true) =>
  useQuery({
    queryKey: [...EMPLOYEES_QUERY_KEY, 'stats', params],
    queryFn: () => getEmployeeStatsFn(params),
    enabled,
    refetchInterval: 60_000,
  })

/** Har qanday o'zgarishdan keyin ro'yxat ham, hisoblagich ham yangilanadi */
function useInvalidate() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_KEY })
}

export const useCreateEmployee = () => {
  const invalidate = useInvalidate()
  return useMutation({ mutationFn: (input: EmployeeInput) => createEmployeeFn(input), onSuccess: invalidate })
}

export const useUpdateEmployee = (id: string) => {
  const invalidate = useInvalidate()
  return useMutation({ mutationFn: (input: EmployeeInput) => updateEmployeeFn(id, input), onSuccess: invalidate })
}

export const useEmployeeDecision = (id: string) => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (body: EmployeeDecisionInput) => decideEmployeeFn(id, body),
    onSuccess: invalidate,
  })
}

/** Vakolat hujjatini ko'rish. Matnli fayl o'qib qaytariladi, qolgani object URL orqali ko'rsatiladi */
export const useEmployeeDocumentContent = (id: string | undefined, version: string | undefined) =>
  useQuery({
    // Hujjat almashtirilsa (qayta yuborish) — yangi versiya, eski kesh ishlatilmaydi
    queryKey: [...EMPLOYEES_QUERY_KEY, 'document', id, version],
    queryFn: async () => {
      const blob = await downloadEmployeeDocumentFn(id!)
      return { blob, text: blob.type.startsWith('text/') ? await blob.text() : null }
    },
    enabled: !!id,
    staleTime: Infinity,
  })
