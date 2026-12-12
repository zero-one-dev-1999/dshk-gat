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
- Markaz navbatlaridagi (`SUBMITTED`, `GIS_RETURNED`, `APPROVED`) demo arizalar faqat `Mocks/data/seedApplications.ts` da.
  `demoVolume.ts` generatori ularni yaratmaydi — testlar navbatlarning aniq tarkibiga tayanadi.
- GIS ish joyi bu ilovada qilinmaydi: GIS bo'limining o'z tizimi bor (rahbar qarori 2026-12-11).
- Yangi tarjima kaliti to'rttala tilga qo'shiladi (`public/locales/*`). Buni `i18n/locales.test.ts`
  tekshiradi.
- Komponent fayllaridan konstanta eksport qilinmaydi.
- `src/Components/ui` — shadcn fayllari. Yangisini `npx shadcn@latest add <nom>` bilan qo'shing.
  Agar `from "cn"` importi paydo bo'lsa, uni `@/Lib/utils` ga almashtiring.
  `select.tsx` da `SelectContent` standarti o'zgartirilgan (`position="popper"`, `align="start"`):
  menyu maydon ostidan ochiladi. `tabs.tsx` da tab tugmasining fokus halqasi olib tashlangan va
  `transition-all` o'rniga `transition-colors` qo'yilgan: bosilganda faqat fon almashadi, chiziq yonib-o'chmaydi.
  Strelka bilan yurganda fokus va faol tab bir xil bo'lgani uchun halqa kerak emas. Bu fayllarni qayta qo'shsangiz, o'zgarishlarni tiklang.
- Windows'da fayl nomlari registrni farqlamaydi: bir papkada `steps.ts` va `Steps.tsx` kabi faqat
  registri farq qiladigan nomlar bo'lmasin.
- Commit, push va deploy faqat foydalanuvchi ruxsati bilan qilinadi.

## Ochiq savollar (rahbar javobini kutmoqda)

1. Fazoviy qatlamlarni kim yuklaydi? Nizom bo'yicha tashkilot.
2. Avtomatik tekshiruvdan o'tmagan ariza tashkilotga qaytadimi, GIS topgan xato esa Markazgami?
3. ID'dagi kod kirillda (БР) bo'ladimi yoki lotinda (BR)?
4. Nizomning 26-bandidagi qo'shimcha maydonlar ixtiyoriymi?
5. Qaror loyihasi yakuniy variantmi?
