import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'

import * as domMatchers from '@testing-library/jest-dom/matchers'
import { cleanup, configure } from '@testing-library/react'

// '@testing-library/jest-dom/vitest' tashqi modul: worker uni keshlaydi va ba'zan matcher'lar
// shu fayl ishlatayotgan `expect` ga ulanmay qoladi ("Invalid Chai property: toBeInTheDocument").
// Setup har bir test fayli uchun qayta bajariladi, shuning uchun bu yerda aniq ulaymiz.
expect.extend(domMatchers)

// Lazy sahifalar + mock kechikishi (login 400 ms) standart 1 s dan oshishi mumkin
configure({ asyncUtilTimeout: 3000 })

// Komponent testlarida doim tarjima kaliti qaytadi — matn tarjimaga bog'liq bo'lmasin
vi.mock('react-i18next', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-i18next')>()
  const t = (key: string) => key
  return {
    ...actual,
    useTranslation: () => ({ t, i18n: { language: 'uz', changeLanguage: async () => {} } }),
    Trans: ({ i18nKey }: { i18nKey: string }) => i18nKey,
  }
})

// node muhitidagi API testlarida window yo'q
if (typeof window !== 'undefined')
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  })

// jsdom'da yo'q: cmdk (qidiruvli select) ro'yxat o'lchamini kuzatadi va tanlangan bandga aylantiradi
if (typeof window !== 'undefined') {
  window.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Element.prototype.scrollIntoView ??= () => {}
}

afterEach(() => {
  cleanup()
  if (typeof localStorage !== 'undefined') localStorage.clear()
})
