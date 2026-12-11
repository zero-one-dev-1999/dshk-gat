import { Suspense, type ComponentType, type LazyExoticComponent } from 'react'

import PageLoader from './PageLoader'

export default function Loadable({ page: Page }: { page: LazyExoticComponent<ComponentType> }) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Page />
    </Suspense>
  )
}
