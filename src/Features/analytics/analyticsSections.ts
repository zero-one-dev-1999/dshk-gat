/**
 * Bosh sahifada kim qaysi tahliliy blokni ko'radi — ruxsatlarga qarab (rol nomlariga emas).
 *
 *  - Oqim (kartochkalar va trend) — arizalarni ko'ra oladigan hamma: tashkilot o'zinikini, Markaz hammasini.
 *  - Muddatlar va qaytarish sabablari — jarayon ishtirokchilari va rahbar (Nizom 10-band: muddatlar monitoringi).
 *    Kuzatuvchi (TZ 4.1.3.2, 8-rol) faqat reyestrni ko'radi; GIS o'z tizimida ishlaydi (rahbar qarori 2026-12-11).
 *  - Hujjat turlari, hududlar va viloyat filtri — butun reyestrni ko'radiganlar.
 *  - Tashkilotlar kesimi — faqat rahbar (REPORT_READ).
 */
import { can, canAny } from '@/Api/auth/accessRules'
import type { Access } from '@/Api/auth/types'

export type AnalyticsSection =
  'kpis' | 'trend' | 'stages' | 'returnReasons' | 'documentTypes' | 'regions' | 'organizations' | 'regionFilter'

export function analyticsSections(access: Access | undefined): Set<AnalyticsSection> {
  const sections = new Set<AnalyticsSection>()
  if (!canAny(access, ['APPLICATION_READ_OWN', 'APPLICATION_READ_ALL'])) return sections
  sections.add('kpis').add('trend')
  if (canAny(access, ['REPORT_READ', 'APPLICATION_REVIEW', 'APPLICATION_READ_OWN', 'EMPLOYEE_APPROVE']))
    sections.add('stages').add('returnReasons')
  if (can(access, 'APPLICATION_READ_ALL')) sections.add('documentTypes').add('regions').add('regionFilter')
  if (can(access, 'REPORT_READ')) sections.add('organizations')
  return sections
}
