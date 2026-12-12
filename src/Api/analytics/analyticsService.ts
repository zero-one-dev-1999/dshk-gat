import { axiosInstance } from '@/Api/axiosInstance'
import { ANALYTICS_SUMMARY_URL } from '@/Api/urls'

import type { AnalyticsParams, AnalyticsSummary } from './types'

export const getAnalyticsSummaryFn = async (params: AnalyticsParams): Promise<AnalyticsSummary> =>
  (await axiosInstance.get<AnalyticsSummary>(ANALYTICS_SUMMARY_URL, { params })).data
