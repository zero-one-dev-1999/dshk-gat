import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { getAnalyticsSummaryFn } from './analyticsService'
import type { AnalyticsParams } from './types'

export const ANALYTICS_QUERY_KEY = ['analytics'] as const

/**
 * Davr yoki viloyat almashganda eski diagramma o'chib ketmasin — yangisi kelguncha ko'rinib turadi.
 * Ariza holati o'zgarganda arizalar kaliti bilan birga yangilanishi shart emas: ko'rsatkichlar tezkor emas,
 * oyna fokusga qaytganda va daqiqada bir yangilanadi.
 */
export const useAnalyticsSummary = (params: AnalyticsParams, enabled = true) =>
  useQuery({
    queryKey: [...ANALYTICS_QUERY_KEY, 'summary', params],
    queryFn: () => getAnalyticsSummaryFn(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
