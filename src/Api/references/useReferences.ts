import { useQuery } from '@tanstack/react-query'

import { getDocumentTypesFn, getLayerCatalogFn, getSoatoFn } from './referencesService'

/** Nomlar Accept-Language bo'yicha keladi — til almashganda faqat LOCALIZED so'rovlar qayta yuklanadi */
export const LOCALIZED = { localized: true } as const

export const REFERENCES_QUERY_KEY = ['references'] as const

// Ma'lumotnomalar kam o'zgaradi
const STALE = 30 * 60_000

export const useDocumentTypes = () =>
  useQuery({
    queryKey: [...REFERENCES_QUERY_KEY, 'document-types'],
    queryFn: getDocumentTypesFn,
    staleTime: STALE,
    meta: LOCALIZED,
  })

export const useSoato = () =>
  useQuery({ queryKey: [...REFERENCES_QUERY_KEY, 'soato'], queryFn: getSoatoFn, staleTime: STALE, meta: LOCALIZED })

export const useLayerCatalog = () =>
  useQuery({
    queryKey: [...REFERENCES_QUERY_KEY, 'layers'],
    queryFn: getLayerCatalogFn,
    staleTime: STALE,
    meta: LOCALIZED,
  })
