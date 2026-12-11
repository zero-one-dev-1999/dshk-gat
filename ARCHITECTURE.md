# DSHK-GAT frontend arxitekturasi

Davlat shaharsozlik geoaxborot tizimi: shaharsozlik hujjatlarini qabul qilish, tekshirish va yagona bazaga joylash.
Tuzilma MONETARY loyihasi andozasida, domen mantiqi esa DSHK-GAT'niki.

## 1. Hozirgi holat va cheklovlar

- **Backend yo'q.** Barcha so'rovlarni [MSW](https://mswjs.io) ushlaydi (`src/Mocks`). Ma'lumotlar brauzerning
  IndexedDB'sida saqlanadi, shuning uchun bitta brauzerda rollarni almashtirib, butun oqimni sinab ko'rish mumkin.
- **MSW handlerlari API shartnomasining o'zi.** Backend jamoasi kelganda endpointlar, javob shakllari va xato
  kodlari shu yerdan olinadi. Haqiqiy backend ulanganda faqat `.env` o'zgaradi:
  `VITE_API_URL=...` va `VITE_USE_MOCKS=false`.
- Normativ asos `docs/normativ/` papkasida: TZ, Nizom, Talablar (2-ilova) va ID tartibi (3-ilova).

## 2. Texnologiyalar

| Soha          | Tanlov                                                           |
| ------------- | ---------------------------------------------------------------- |
| Asos          | React 19, TypeScript (strict), Vite 8 (rolldown), React Compiler |
| Marshrutlash  | React Router 8 (`createBrowserRouter`)                           |
| Server holati | TanStack Query 5                                                 |
| UI holati     | Zustand 5 (faqat UI: sidebar, mavzu)                             |
| HTTP          | Axios, yagona instance                                           |
| Formalar      | React Hook Form + Zod 4                                          |
| UI            | shadcn/ui (Radix), Tailwind CSS 4, lucide-react, sonner          |
| Tarjima       | i18next: `uz`, `uz-cyrl`, `ru`, `en`                             |
| Mock          | MSW 3 + idb-keyval                                               |
| Test          | Vitest, Testing Library, jsdom, fake-indexeddb                   |

## 3. Papkalar

```
src/
  Api/            # backend bilan aloqa: har bir domen uchun service + hooks + types + *Rules
    axiosInstance.ts  urls.ts  apiError.ts
    auth/  references/  applications/
  Mocks/          # mock backend: handlers/, data/, lib/, db.ts, browser.ts
  Routes/         # paths.ts, pageImports.ts (lazy), mainRoutes.ts, router.tsx
  Guards/         # AuthGuard, GuestGuard, PermissionGuard
  Layouts/        # AuthLayout, DashboardLayout
  Pages/          # har bir sahifa: Pages/<Nom>/index.tsx (default export)
  Features/       # domen komponentlari: process/, references/, keyin applications/, map/
  Components/
    ui/           # shadcn generatsiya qilgan fayllar (qo'lda tahrir minimal)
    common/       # umumiy kichik komponentlar, rhf-elements/
    organisms/    # sidebar, header, error-modal, error-boundary
  Hooks/  Lib/  Store/  i18n/  Assets/styles/  test/
public/locales/<lng>/translation.json
```

## 4. Asosiy qoidalar

### Ma'lumot oqimi

- Komponent → `use*` hook (`Api/<domen>/use*.ts`) → `*Service.ts` → `axiosInstance`.
  Komponent ichida to'g'ridan-to'g'ri axios chaqirilmaydi.
- Endpoint yo'llari faqat `Api/urls.ts` da turadi.
- Query key'lar domen prefiksi bilan yoziladi (`['references', 'soato']`, `['me']`).
- Javobdagi nomlar tilga bog'liq bo'lsa, so'rovga `meta: LOCALIZED` qo'yiladi. Til almashganda faqat shunday
  so'rovlar qayta yuklanadi (`Lib/queryClient.ts`).
- Logout'da `queryClient.clear()` chaqiriladi: keyingi foydalanuvchiga oldingisining ma'lumoti qolmasin.

### Xatolar

- Backend xatolari RFC 7807 (`application/problem+json`) formatida keladi, mashina o'qiydigan `code` bilan:
  `INVALID_CREDENTIALS`, `VALIDATION_FAILED`, ...
- Interfeys mantig'i matnga emas, `code` ga qaraydi. Foydalanuvchiga ko'rinadigan matn `errors.<CODE>`
  tarjimasidan olinadi (`Lib/errorMessage.ts`).
- Xato sukut bo'yicha global modalda ko'rsatiladi. Xatoni o'zi ko'rsatadigan so'rov (masalan, forma maydoni
  ostida) `{ skipErrorModal: true }` bilan yuboriladi.
- 401 kelganda token bir marta yangilanadi. Bir vaqtda kelgan 401'lar bitta refresh promise'ni bo'lishadi.
  Refresh ham rad etilsa, foydalanuvchi `/sign-in?from=...` ga yuboriladi.

### Ruxsatlar

- Interfeys rol nomlariga emas, ruxsatlarga (`/me/access` → `permissions`) qaraydi: `can`, `canAny`,
  `useCan`. Rol → ruxsat xaritasi backend'ning ishi; hozircha u `Mocks/lib/rolePermissions.ts` da.
- Sidebar bandining ruxsati marshrut ruxsati bilan bir xil bo'lishi shart. Buni `Routes/routes.test.ts`
  tekshiradi.
- Ruxsat yo'q bo'lsa tugma ko'rsatilmaydi. Bu faqat interfeysni tozalaydi: yakuniy tekshiruv serverda.

### Biznes qoidalari

- Sof funksiyalar `*Rules.ts` fayllarida yoziladi va unit-testlar bilan qoplanadi. Ular React'ga va
  tarmoqqa bog'liq emas. Misollar: `accessRules.ts`, `applicationRules.ts` (ariza holat mashinasi),
  `Lib/workdays.ts` (ish kunlari).
- Mock handlerlar ham shu qoidalarni ishlatadi. Shu tufayli interfeys va "server" bir xil ishlaydi.

### Sahifalar va marshrutlar

- Har bir sahifa `Routes/paths.ts` + `Routes/pageImports.ts` (lazy) orqali ulanadi va alohida chunk bo'ladi.
- Tab, filtr, tanlangan element kabi holat URL'da saqlanadi (`?tab=layers&layer=Funksiya`). Shunda havolani
  ulashganda o'sha holat ochiladi.

### Kod uslubi

- Komponent fayllaridan konstanta yoki funksiya eksport qilinmaydi (React Fast Refresh shuni talab qiladi).
  Ular yonidagi `.ts` faylga chiqariladi.
- Izohlar kod nima qilayotganini emas, nima uchun shunday qilinganini tushuntiradi. Izohlar o'zbekcha yoziladi.
- O'zbekcha matnlarda oddiy apostrof (`'`) ishlatiladi.
- Prettier: `singleQuote`, `semi: false`, `printWidth: 120`.

## 5. Domen

### Ariza oqimi

```
Tashkilot      Markaz              GIS                  Markaz
DRAFT ──► SUBMITTED ──► IN_GIS ──► APPROVED ──► PUBLISHED
  ▲            │            │
  └─ RETURNED ◄┘            ▼
       ▲              GIS_RETURNED ──► (Markaz: IN_GIS ga qayta yoki RETURNED)
       └──────────────────┘
```

- Qaytarishda (`RETURN`, `GIS_RETURN`) izoh majburiy.
- GIS qaytargan ariza avval Markazga boradi.
- Bosqich muddatlari ish kunida: tashkilot hujjat tasdiqlangach 10 kun ichida yuboradi, Markaz 3 kunda
  ko'rib chiqadi, GIS 5 kunda, Markaz yuklashni 1 kunda bajaradi.
- Qoidalar `Api/applications/applicationRules.ts` da.

### Hujjat identifikatori (3-ilova)

- Format: `TT–SOATO–YYYY–NNNN`, masalan `БР–1726280–2026–0001`.
- ID'ni faqat tizim beradi. U qo'lda kiritilmaydi va o'zgartirilmaydi.
- Yangi tahrir yangi ID oladi, eskisi arxivlanib, yangisi bilan bog'lanadi.
- Hujjat bir nechta hududni qamrasa, yuqoriroq darajadagi SOATO kodi olinadi.
- Generator: `Mocks/lib/documentId.ts`. Haqiqiy tizimda bu backend'ning ishi.

### Arizalar API (mock shartnomasi)

| Metod                | Yo'l                                   | Vazifasi                                                                                   |
| -------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------ |
| GET                  | `/applications?q=&status=&page=&size=` | Ro'yxat: tashkilot o'zinikini, Markaz/GIS hammasini (boshqalarning qoralamasidan tashqari) |
| POST                 | `/applications`                        | Qoralama yaratish (maydonlar ixtiyoriy, lekin berilgani to'g'ri bo'lishi kerak)            |
| GET / PATCH / DELETE | `/applications/:id`                    | O'qish / qoralamani tahrirlash / hech qachon yuborilmagan qoralamani o'chirish             |
| POST / DELETE / GET  | `/applications/:id/files[/:fileId]`    | Fayl yuklash (multipart: `kind`, `file`; har turdan bittasi) / o'chirish / yuklab olish    |
| POST                 | `/applications/:id/actions`            | Holat amali: `{ action, comment? }`                                                        |

- Ko'rishga ruxsat bo'lmagan ariza uchun 404 qaytadi (borligi ham oshkor qilinmaydi).
- `SUBMIT` to'liq bo'lmasa: 400 `SUBMIT_INCOMPLETE`, `errors.missing` — yetishmagan bandlar (`missingForSubmit`).
- `ACCEPT` da (Markaz qabul qilganda) hujjatga 3-ilova bo'yicha ID beriladi. Qayta qabul qilish va yuklashda ID o'zgarmaydi.
- Fayl cheklovlari (`FILE_RULES`) — taxmin, normativda ko'rsatilmagan.

### Xarita

- ArcGIS Maps SDK (`@arcgis/core`) faqat xarita uchun; tugmalar va panel — shadcn. Calcite ishlatilmaydi.
- Chegara GeoJSON (WGS-84) `MultiPolygon` sifatida saqlanadi; xarita ichida Web Mercator.
  GeoJSON va ArcGIS halqa yo'nalishi teskari — konvertor `Features/map/esriRings.ts`.
- Import qilingan GeoJSON `boundaryRules.ts` dan o'tadi: faqat poligonlar, gradus koordinatalar, O'zbekiston hududi.
- `BoundaryMap` og'ir — faqat `lazy()` bilan import qilinadi; jsdom testlarida stub bilan almashtiriladi.

### Ma'lumotnomalar

- Hujjat turlari, SOATO va qatlam talablari (2-ilova, 21 qatlam va 1 jadval) manbadagidek kirillda
  saqlanadi. Lotin ko'rinishi `cyrToLat()` bilan hosil qilinadi, shuning uchun qo'lda ko'chirishda xato
  kirib qolmaydi.
- Manbadagi noaniqliklar `sourceNote` maydonida saqlanadi va interfeysda ko'rsatiladi.

## 6. Test

- `npm test` hammasini ishga tushiradi.
- Qoidalar (`*Rules`) unit-testlar bilan tekshiriladi.
- Mock API shartnomasi `Mocks/handlers/*.test.ts` da tekshiriladi. Fayl yuklash testlari `node` muhitida
  (`// @vitest-environment node` + `test/nodeEnv.ts`): jsdom'ning `File` klassi Node multipart parseri bilan mos emas.
- Foydalanuvchi oqimi `Routes/appFlow.test.tsx` da tekshiriladi: haqiqiy marshrutlar, guardlar, axios va MSW
  birga ishlaydi.
- Komponent testlarida `react-i18next` mock qilingan va matn o'rniga tarjima kaliti chiqadi.
