/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend manzili (`/api` siz). Bo'sh bo'lsa so'rovlar shu domenga ketadi */
  readonly VITE_API_URL?: string
  /** `false` bo'lmasa so'rovlarni MSW ushlaydi */
  readonly VITE_USE_MOCKS?: string
  /** OneID orqali kirish manzili — backend avtorizatsiya oqimini tayyorlagach uning manziliga almashtiriladi */
  readonly VITE_ONEID_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
