import { axiosInstance } from '@/Api/axiosInstance'
import { REPORT_CONSOLIDATED_URL } from '@/Api/urls'

import type { ConsolidatedReport, ReportParams } from './types'

export const getConsolidatedReportFn = async (params: ReportParams): Promise<ConsolidatedReport> =>
  (await axiosInstance.get<ConsolidatedReport>(REPORT_CONSOLIDATED_URL, { params })).data
