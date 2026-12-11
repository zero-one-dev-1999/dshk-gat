import { axiosInstance } from '@/Api/axiosInstance'
import { REF_DOCUMENT_TYPES_URL, REF_LAYERS_URL, REF_SOATO_URL } from '@/Api/urls'

import type { DocumentType, LayerCatalog, SoatoUnit } from './types'

export const getDocumentTypesFn = async (): Promise<DocumentType[]> =>
  (await axiosInstance.get<DocumentType[]>(REF_DOCUMENT_TYPES_URL)).data

export const getSoatoFn = async (): Promise<SoatoUnit[]> => (await axiosInstance.get<SoatoUnit[]>(REF_SOATO_URL)).data

export const getLayerCatalogFn = async (): Promise<LayerCatalog> =>
  (await axiosInstance.get<LayerCatalog>(REF_LAYERS_URL)).data
