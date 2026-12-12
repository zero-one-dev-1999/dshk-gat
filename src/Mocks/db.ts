/**
 * Mock backend ombori — IndexedDB (idb-keyval). Sahifa yangilanganda ma'lumot saqlanib qoladi,
 * shuning uchun ariza oqimini rollar orasida (tashkilot → markaz → GIS) haqiqiydek sinab ko'rish mumkin.
 *
 * Seed versiyasi o'zgarsa ombor qayta to'ldiriladi — sxema o'zgarganda eski ma'lumot xalaqit bermasin.
 */
import { clear, createStore, del, get, set } from 'idb-keyval'

import type { Application } from '@/Api/applications/types'

import { SEED_ORGANIZATIONS, SEED_USERS, type DbOrganization, type DbUser } from './data/seed'
import { GENERATED_APPLICATIONS, GENERATED_ORGANIZATIONS, GENERATED_USERS } from './data/demoVolume'
import { SEED_APPLICATIONS } from './data/seedApplications'
import { seedNotifications, type DbNotification } from './lib/notificationFanout'

const SEED_VERSION = 8

export interface DbSession {
  accessToken: string
  refreshToken: string
  userId: string
  accessExpiresAt: number
}

interface Tables {
  organizations: DbOrganization[]
  users: DbUser[]
  sessions: DbSession[]
  applications: Application[]
  notifications: DbNotification[]
}

const store = createStore('dshk-gat-mock', 'kv')

const seedTables = (): Tables => ({
  organizations: structuredClone([...SEED_ORGANIZATIONS, ...GENERATED_ORGANIZATIONS]),
  users: structuredClone([...SEED_USERS, ...GENERATED_USERS]),
  sessions: [],
  // Qo'lda yozilganlar — demo ssenariylari; generatsiya qilinganlar — bosh sahifa diagrammalari uchun hajm
  applications: structuredClone([...SEED_APPLICATIONS, ...GENERATED_APPLICATIONS]),
  // Ikki kundan eskilari o'qilgan — demo'da o'qilgan va o'qilmaganlar aralash ko'rinsin
  notifications: seedNotifications(SEED_APPLICATIONS, SEED_USERS, SEED_ORGANIZATIONS, '2026-12-09T00:00:00Z'),
})

let ready: Promise<void> | null = null

function ensureSeeded(): Promise<void> {
  ready ??= (async () => {
    if ((await get<number>('seedVersion', store)) === SEED_VERSION) return
    await clear(store)
    const tables = seedTables()
    await Promise.all(Object.entries(tables).map(([k, v]) => set(k, v, store)))
    await set('seedVersion', SEED_VERSION, store)
  })()
  return ready
}

export const db = {
  async all<K extends keyof Tables>(table: K): Promise<Tables[K]> {
    await ensureSeeded()
    return (await get<Tables[K]>(table, store)) ?? []
  },

  async save<K extends keyof Tables>(table: K, rows: Tables[K]): Promise<void> {
    await ensureSeeded()
    await set(table, rows, store)
  },

  /** Fayl mazmuni alohida kalitda — jadvalni o'qiganda megabaytlar tortilmasin */
  async getBlob(fileId: string): Promise<Blob | undefined> {
    await ensureSeeded()
    return get<Blob>(`blob:${fileId}`, store)
  },

  async putBlob(fileId: string, blob: Blob): Promise<void> {
    await ensureSeeded()
    await set(`blob:${fileId}`, blob, store)
  },

  async deleteBlob(fileId: string): Promise<void> {
    await del(`blob:${fileId}`, store)
  },

  /** Demo ma'lumotlarni boshlang'ich holatga qaytarish */
  async reset(): Promise<void> {
    ready = null
    await clear(store)
    await ensureSeeded()
  },
}
