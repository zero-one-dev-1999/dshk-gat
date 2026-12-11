import { delay, http, HttpResponse } from 'msw'

import type { CodedValue, DocumentType, FieldSpec, LayerCatalog, SoatoUnit } from '@/Api/references/types'

import { DOCUMENT_TYPES } from '../data/documentTypes'
import { LAYER_CATALOG } from '../data/layerCatalog'
import { SOATO_UNITS } from '../data/soato'
import { API, currentUser, localizer } from '../lib/http'

type T = (text: string) => string

// Kodlar (БР, LB1, 1726280) va tizim nomlari (Funksiya, Mavjud_holat) tarjima qilinmaydi — faqat matnlar
const coded = (t: T) => (v: CodedValue) => ({ ...v, name: t(v.name) })
const field = (t: T) => (f: FieldSpec) => ({ ...f, alias: t(f.alias), domain: f.domain?.map(coded(t)) })

export const referenceHandlers = [
  http.get(`${API}/references/document-types`, async ({ request }) => {
    const user = await currentUser(request)
    if (user instanceof Response) return user
    const t = localizer(request)
    return HttpResponse.json<DocumentType[]>(
      DOCUMENT_TYPES.map((d) => ({ ...d, name: t(d.name), legalBasis: t(d.legalBasis) })),
    )
  }),

  http.get(`${API}/references/soato`, async ({ request }) => {
    const user = await currentUser(request)
    if (user instanceof Response) return user
    const t = localizer(request)
    return HttpResponse.json<SoatoUnit[]>(SOATO_UNITS.map(coded(t)) as SoatoUnit[])
  }),

  http.get(`${API}/references/layers`, async ({ request }) => {
    const user = await currentUser(request)
    if (user instanceof Response) return user
    await delay(200)
    const t = localizer(request)
    return HttpResponse.json<LayerCatalog>({
      coordinateSystem: LAYER_CATALOG.coordinateSystem,
      commonFields: LAYER_CATALOG.commonFields.map(field(t)),
      layers: LAYER_CATALOG.layers.map((l) => ({
        ...l,
        title: t(l.title),
        description: t(l.description),
        source: t(l.source),
        sourceNote: l.sourceNote && t(l.sourceNote),
        fields: l.fields.map(field(t)),
      })),
    })
  }),
]
