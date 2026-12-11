import { create } from 'zustand'

import type { ParsedApiError } from '@/Api/apiError'

interface ErrorModalState {
  error: ParsedApiError | null
  open: (error: ParsedApiError) => void
  close: () => void
}

export const useErrorModalStore = create<ErrorModalState>((set) => ({
  error: null,
  open: (error) => set({ error }),
  close: () => set({ error: null }),
}))
