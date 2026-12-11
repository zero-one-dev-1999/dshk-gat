import { useDocumentTypes, useSoato } from '@/Api/references/useReferences'

/** Kod → nom (ma'lumotnoma hali yuklanmagan bo'lsa kodning o'zi) */
export function useLookups() {
  const { data: types } = useDocumentTypes()
  const { data: soato } = useSoato()
  return {
    documentTypeName: (code: string) => types?.find((d) => d.code === code)?.name ?? code,
    soatoName: (code: string) => soato?.find((u) => u.code === code)?.name ?? code,
  }
}
