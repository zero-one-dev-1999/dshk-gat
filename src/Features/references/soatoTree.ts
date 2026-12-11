import type { SoatoUnit } from '@/Api/references/types'

/**
 * Jadval uchun tartib: har bir viloyat, ostida uning tuman/shaharlari.
 * Qidiruv kod yoki nom bo'yicha; tuman topilsa, kontekst uchun viloyati ham ko'rsatiladi.
 */
export function soatoTree(units: SoatoUnit[], query = ''): SoatoUnit[] {
  const q = query.trim().toLowerCase()
  const matches = (u: SoatoUnit) => !q || u.code.includes(q) || u.name.toLowerCase().includes(q)

  const result: SoatoUnit[] = []
  for (const region of units.filter((u) => u.level === 'REGION')) {
    const children = units.filter((u) => u.parentCode === region.code).sort((a, b) => a.code.localeCompare(b.code))
    const regionMatches = matches(region)
    const matchedChildren = regionMatches ? children : children.filter(matches)
    if (regionMatches || matchedChildren.length) result.push(region, ...matchedChildren)
  }
  return result
}
