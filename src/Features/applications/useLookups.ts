import { useDocumentTypes, useSoato } from '@/Api/references/useReferences'
import type { SelectOption } from '@/Components/common/rhf-elements/RHFSelect'

/** Kod → nom (ma'lumotnoma hali yuklanmagan bo'lsa kodning o'zi) va select variantlari */
export function useLookups() {
  const { data: types } = useDocumentTypes()
  const { data: soato } = useSoato()
  const regions = (soato ?? []).filter((u) => u.level === 'REGION')
  return {
    documentTypeName: (code: string) => types?.find((d) => d.code === code)?.name ?? code,
    soatoName: (code: string) => soato?.find((u) => u.code === code)?.name ?? code,
    /** Viloyat sarlavhasi ostida: viloyatning o'zi va uning tuman/shaharlari */
    soatoOptions: regions.flatMap((region): SelectOption[] => [
      { value: region.code, label: region.name, group: region.name },
      ...(soato ?? [])
        .filter((u) => u.parentCode === region.code)
        .map((u) => ({ value: u.code, label: `${u.name} (${u.code})`, group: region.name })),
    ]),
    regionOptions: regions.map((r) => ({ value: r.code, label: r.name })),
  }
}
