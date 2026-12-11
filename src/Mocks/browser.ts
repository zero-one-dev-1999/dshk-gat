import { setupWorker } from 'msw/browser'

import { handlers } from './handlers'

export async function startMocks() {
  const worker = setupWorker(...handlers)
  await worker.start({
    // Shriftlar, locales va Vite modullari haqiqiy tarmoqqa o'tadi
    onUnhandledFrame: 'bypass',
    quiet: true,
  })
}
