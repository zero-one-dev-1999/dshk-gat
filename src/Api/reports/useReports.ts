import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { getConsolidatedReportFn } from './reportService'
import type { ReportParams } from './types'

export const REPORTS_QUERY_KEY = ['reports'] as const

/** Davr almashganda eski hisobot yangisi kelguncha ko'rinib turadi (sahifa "sakramasin") */
export const useConsolidatedReport = (params: ReportParams) =>
  useQuery({
    queryKey: [...REPORTS_QUERY_KEY, 'consolidated', params],
    queryFn: () => getConsolidatedReportFn(params),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
