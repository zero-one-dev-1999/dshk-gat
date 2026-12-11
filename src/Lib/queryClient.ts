import { QueryClient } from '@tanstack/react-query'

import { apiErrorStatus } from '@/Api/apiError'
import i18n from '@/i18n'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // 4xx qayta urinish bilan tuzalmaydi — faqat tarmoq va 5xx xatolarida bir marta
      retry: (failureCount, error) => {
        const status = apiErrorStatus(error)
        return failureCount < 1 && (status === null || status >= 500)
      },
      refetchOnWindowFocus: false,
    },
  },
})

// Nomlar Accept-Language bo'yicha keladi: til almashganda faqat LOCALIZED so'rovlar qayta yuklanadi
i18n.on('languageChanged', () => {
  void queryClient.invalidateQueries({ predicate: (q) => q.meta?.localized === true })
})
