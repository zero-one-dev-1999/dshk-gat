import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'

import PageHeader from '@/Components/common/PageHeader'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/Components/ui/tabs'
import DocumentTypesTab from '@/Features/references/DocumentTypesTab'
import LayersTab from '@/Features/references/LayersTab'
import SoatoTab from '@/Features/references/SoatoTab'

const TABS = ['document-types', 'soato', 'layers'] as const
type Tab = (typeof TABS)[number]
const TAB_LABEL: Record<Tab, string> = {
  'document-types': 'references.tabs.documentTypes',
  soato: 'references.tabs.soato',
  layers: 'references.tabs.layers',
}

export default function ReferencesPage() {
  const { t } = useTranslation()
  // Tab manzilda — havolani ulashganda o'sha bo'lim ochiladi
  const [params, setParams] = useSearchParams()
  const tab: Tab = TABS.find((x) => x === params.get('tab')) ?? 'document-types'

  return (
    <>
      <PageHeader title={t('references.title')} description={t('references.subtitle')} />
      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })}>
        <TabsList className="mb-2">
          {TABS.map((x) => (
            <TabsTrigger key={x} value={x}>
              {t(TAB_LABEL[x])}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="document-types">
          <DocumentTypesTab />
        </TabsContent>
        <TabsContent value="soato">
          <SoatoTab />
        </TabsContent>
        <TabsContent value="layers">
          <LayersTab />
        </TabsContent>
      </Tabs>
    </>
  )
}
