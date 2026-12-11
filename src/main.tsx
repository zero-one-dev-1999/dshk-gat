import '@/Assets/styles/index.css'
import '@/i18n'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from '@/App'
import { MOCKS_ENABLED } from '@/Lib/env'

async function bootstrap() {
  // Birinchi so'rovdan oldin service worker ishga tushishi kerak, aks holda /me haqiqiy tarmoqqa ketadi
  if (MOCKS_ENABLED) {
    const { startMocks } = await import('@/Mocks/browser')
    await startMocks()
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void bootstrap()
