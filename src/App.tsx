import { QueryClientProvider } from '@tanstack/react-query'
// import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { Suspense } from 'react'
import { RouterProvider } from 'react-router'

import PageLoader from '@/Components/common/PageLoader'
import ErrorModal from '@/Components/organisms/error-modal/ErrorModal'
import { Toaster } from '@/Components/ui/sonner'
import { TooltipProvider } from '@/Components/ui/tooltip'
import { queryClient } from '@/Lib/queryClient'
import { router } from '@/Routes/router'

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={300}>
        {/* Tarjimalar HTTP orqali yuklanadi — birinchi render shu yerda kutadi */}
        <Suspense fallback={<PageLoader fullScreen />}>
          <RouterProvider router={router} />
          <ErrorModal />
        </Suspense>
        <Toaster position="top-right" richColors closeButton />
      </TooltipProvider>
      {/* {import.meta.env.DEV && <ReactQueryDevtools buttonPosition="bottom-left" />} */}
    </QueryClientProvider>
  )
}
