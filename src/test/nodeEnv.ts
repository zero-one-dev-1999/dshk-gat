/**
 * API shartnoma testlari `node` muhitida ishlaydi: jsdom'ning File/FormData klasslari Node (undici)
 * multipart parseri bilan mos emas, brauzerda esa bu muammo yo'q. Node'da yetishmaydiganlar:
 * document.cookie (js-cookie uchun) va mutlaq baseURL (axios http adapteri uchun).
 */
import { API_BASE_URL, axiosInstance } from '@/Api/axiosInstance'

const ORIGIN = 'http://localhost'

export function setupNodeApiEnv() {
  const jar = new Map<string, string>()
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      get cookie() {
        return [...jar].map(([k, v]) => `${k}=${v}`).join('; ')
      },
      set cookie(raw: string) {
        const [pair, ...attrs] = raw.split(';')
        const eq = pair.indexOf('=')
        const key = pair.slice(0, eq).trim()
        const expires = attrs.find((a) => a.trim().toLowerCase().startsWith('expires='))
        if (expires && new Date(expires.split('=')[1]) < new Date()) jar.delete(key)
        else jar.set(key, pair.slice(eq + 1))
      },
    },
  })
  axiosInstance.defaults.baseURL = `${ORIGIN}${API_BASE_URL}`
}
