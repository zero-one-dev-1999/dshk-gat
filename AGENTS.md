# AGENTS.md

DSHK-GAT (Davlat shaharsozlik geoaxborot tizimi) loyihasining frontend qismi. Avval `ARCHITECTURE.md` ni o'qing.

## Buyruqlar

```bash
npm run dev        # http://localhost:5173, mock backend yoqilgan
npm run lint
npm run typecheck
npm test           # vitest run
npm run build
```

Ishni topshirishdan oldin: `lint`, keyin `typecheck`, keyin `test`, keyin `build`.

## Qat'iy qoidalar

- Backend yo'q. Yangi endpoint qo'shganda uchala joy birga yangilanadi: `Api/urls.ts`, service va hook
  (`Api/<domen>/`), hamda MSW handler (`Mocks/handlers/`). Handler — API shartnomasi.
- Xatolar RFC 7807 formatida, `code` bilan qaytariladi (`Mocks/lib/http.ts` → `problem()`).
- Interfeys rol nomlariga emas, ruxsatlarga qaraydi. Sidebar va marshrut ruxsatlari bir xil bo'lishi kerak.
- Biznes qoidalari `*Rules.ts` sof funksiyalariga yoziladi va testlanadi.
- Normativ matnlar (`Mocks/data/*`) manbadagidek kirillda turadi. Ularni qo'lda lotinga ko'chirmang.
- Hujjat ID'si (`TT–SOATO–YYYY–NNNN`) hech qachon qo'lda kiritilmaydi.
- Yangi tarjima kaliti to'rttala tilga qo'shiladi (`public/locales/*`). Buni `i18n/locales.test.ts`
  tekshiradi.
- Komponent fayllaridan konstanta eksport qilinmaydi.
- `src/Components/ui` — shadcn fayllari. Yangisini `npx shadcn@latest add <nom>` bilan qo'shing.
  Agar `from "cn"` importi paydo bo'lsa, uni `@/Lib/utils` ga almashtiring.
  `select.tsx` da `SelectContent` standarti o'zgartirilgan (`position="popper"`, `align="start"`):
  menyu maydon ostidan ochiladi. Faylni qayta qo'shsangiz, buni tiklang.
- Windows'da fayl nomlari registrni farqlamaydi: bir papkada `steps.ts` va `Steps.tsx` kabi faqat
  registri farq qiladigan nomlar bo'lmasin.
- Commit, push va deploy faqat foydalanuvchi ruxsati bilan qilinadi.

## Ochiq savollar (rahbar javobini kutmoqda)

1. Fazoviy qatlamlarni kim yuklaydi? Nizom bo'yicha tashkilot.
2. Avtomatik tekshiruvdan o'tmagan ariza tashkilotga qaytadimi, GIS topgan xato esa Markazgami?
3. Xodimni ro'yxatga olish: admin o'zi qo'shadimi yoki Markaz tasdiqlaydimi?
4. ID'dagi kod kirillda (БР) bo'ladimi yoki lotinda (BR)?
5. Nizomning 26-bandidagi qo'shimcha maydonlar ixtiyoriymi?
6. Qaror loyihasi yakuniy variantmi?
