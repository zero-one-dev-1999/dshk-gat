import { canBlock, canUnblock, inSoato, isValidTin, validateOrganization } from './organizationRules'

const valid = {
  name: '"Test" MChJ',
  tin: '301234567',
  soatoCode: '1726',
  address: "Toshkent sh., Navoiy ko'chasi, 1",
  phone: '71 200 00 00',
}

describe('tashkilot qoidalari', () => {
  it('STIR — aniq 9 raqam', () => {
    expect(isValidTin('301234567')).toBe(true)
    expect(isValidTin('30123456')).toBe(false)
    expect(isValidTin('30123456a')).toBe(false)
  })

  it("to'g'ri ma'lumotda xato yo'q, noto'g'risida maydon bo'yicha kod", () => {
    expect(validateOrganization(valid)).toEqual({})
    expect(validateOrganization({ ...valid, name: ' ', tin: '123', phone: '1', soatoCode: '' })).toEqual({
      name: 'REQUIRED',
      tin: 'INVALID_TIN',
      phone: 'INVALID_PHONE',
      soatoCode: 'REQUIRED',
    })
    expect(validateOrganization({ ...valid, address: 'x'.repeat(301) }).address).toBe('TOO_LONG')
  })

  it('faqat faol tashkilot bloklanadi, faqat bloklangani ochiladi', () => {
    expect(canBlock('ACTIVE')).toBe(true)
    expect(canBlock('BLOCKED')).toBe(false)
    expect(canUnblock('BLOCKED')).toBe(true)
  })

  it('viloyat filtri tumanlarni ham qamraydi', () => {
    expect(inSoato('1726283', '1726')).toBe(true)
    expect(inSoato('1706401', '1726')).toBe(false)
    expect(inSoato(null, '1726')).toBe(false)
  })
})
