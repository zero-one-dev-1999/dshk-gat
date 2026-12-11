import Cookies from 'js-cookie'

const ACCESS_KEY = 'dshk_access'
const REFRESH_KEY = 'dshk_refresh'

const options = (): Cookies.CookieAttributes => ({
  sameSite: 'strict',
  secure: typeof location !== 'undefined' && location.protocol === 'https:',
})

export const tokenStorage = {
  getAccess: () => Cookies.get(ACCESS_KEY) ?? null,
  getRefresh: () => Cookies.get(REFRESH_KEY) ?? null,
  set(access: string, refresh: string) {
    Cookies.set(ACCESS_KEY, access, options())
    Cookies.set(REFRESH_KEY, refresh, options())
  },
  clear() {
    Cookies.remove(ACCESS_KEY)
    Cookies.remove(REFRESH_KEY)
  },
}
