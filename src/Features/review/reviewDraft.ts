/**
 * Tekshiruv ro'yxatidagi belgilar qoralamasi — brauzerda saqlanadi. Xodim boshqa sahifaga o'tib qaytsa
 * yoki sahifani yangilasa ham belgilari yo'qolmasin.
 *
 * Belgi arizaning aniq bir "kelishi"ga tegishli: tashkilot tuzatib qayta yuborsa, holat o'zgargan vaqt
 * (`statusChangedAt`) boshqa bo'ladi va eski belgilar ko'rsatilmaydi — tekshiruv yangidan boshlanadi.
 * Qoralama shaxsiy: boshqa xodim o'z belgilarini qo'yadi.
 */
import type { ReviewChecks } from '@/Api/applications/reviewRules'
import { RETURN_REASONS } from '@/Api/applications/types'

export interface DraftRef {
  userId: string
  appId: string
  /** Arizaning joriy holatga o'tgan vaqti */
  version: string
}

const PREFIX = 'dshk:review-draft'
const keyOf = (ref: DraftRef) => `${PREFIX}:${ref.userId}:${ref.appId}`

export function loadReviewDraft(ref: DraftRef): ReviewChecks {
  try {
    const raw = localStorage.getItem(keyOf(ref))
    if (!raw) return {}
    const saved = JSON.parse(raw) as { version?: string; checks?: Record<string, unknown> }
    if (saved.version !== ref.version || !saved.checks) return {}
    // Faqat taniqli band va belgilar — eski yoki buzilgan yozuv sahifani buzmasin
    return Object.fromEntries(
      RETURN_REASONS.flatMap((r) =>
        saved.checks![r] === 'ok' || saved.checks![r] === 'issue' ? [[r, saved.checks![r]]] : [],
      ),
    ) as ReviewChecks
  } catch {
    return {}
  }
}

export function saveReviewDraft(ref: DraftRef, checks: ReviewChecks): void {
  try {
    const marked = Object.values(checks).some(Boolean)
    if (marked) localStorage.setItem(keyOf(ref), JSON.stringify({ version: ref.version, checks }))
    else localStorage.removeItem(keyOf(ref))
  } catch {
    // Saqlash imkoni bo'lmasa (yashirin rejim, joy tugagan) — belgilar shu sahifada ishlayveradi
  }
}

export function clearReviewDraft(ref: Pick<DraftRef, 'userId' | 'appId'>): void {
  try {
    localStorage.removeItem(`${PREFIX}:${ref.userId}:${ref.appId}`)
  } catch {
    // ahamiyatsiz
  }
}
