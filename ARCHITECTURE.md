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
- **GIS ish joyi bu ilovada qilinmaydi** (rahbar qarori 2026-12-11): GIS bo'limining o'z tizimi bor, ikkala tizim
  bitta bazaga ulangan. Bu yerda GIS faqat ariza holatini o'zgartiradi (`IN_GIS` → `APPROVED` / `GIS_RETURNED`).
- **Demo ma'lumotlar** ikki qismdan iborat. `Mocks/data/seedApplications.ts` — qo'lda yozilgan ssenariylar: Markaz
  navbatlari (`SUBMITTED`, `GIS_RETURNED`, `APPROVED`) faqat shu yerda, testlar ularning aniq tarkibiga tayanadi.
  `Mocks/data/demoVolume.ts` — bosh sahifa diagrammalari uchun deterministik generator: 2026-yil avgust–dekabr,
  ~180 ariza, 6 ta qo'shimcha tashkilot. Uning arizalari faqat `PUBLISHED`, `RETURNED` yoki `IN_GIS` holatida.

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
  Features/       # domen komponentlari: process/, references/, applications/, review/, map/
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
- Rahbar qarori (2026-12-12): ikki qutb — **Markaz** va **tizim ishtirokchisi** (interfeysda oldingi "tashkilot"
  o'rniga). Kodda (`organization`, `ORG_*`) va bu hujjatda "tashkilot" — tizim ishtirokchisi degani. Oltita rol:
  - Markaz: `SYSTEM_ADMIN` (Markaz administratori), `LEADER` (Markaz rahbari: `REPORT_READ` bilan tahliliy
    ma'lumotlar, arizalarni o'zgartirmaydi), `CENTER_SPECIALIST` (hujjatlar bilan ishlash mutaxassisi),
    `GIS_SPECIALIST` (fazoviy ma'lumotlar);
  - tizim ishtirokchisi: `ORG_ADMIN` (administrator), `ORG_EMPLOYEE` (xodim).
    TZ dagi kuzatuvchi roli olib tashlangan. Login sahifasidagi demo ro'yxatda har rolga bitta akkaunt
    (`DEMO_ACCOUNT_IDS`, `Mocks/data/seed.ts`).
- `REPORT_READ` Markaz mutaxassisida ham bor: yig'ma hisobotni Markaz tuzadi va Milliy qo'mitaga taqdim etadi
  (Nizom 10-band).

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
- Tashkilot bloklansa, jarayondagi arizalari `BLOCKED` ga o'tadi (`statusBeforeBlock` eslab qolinadi; qoralama va
  yuklanganlar tegilmaydi). Blokdan chiqarilganda oldingi holatga qaytadi va bosqich muddati yangidan boshlanadi.
  Bu holat amali emas — tarixda `BLOCK` / `UNBLOCK` yozuvi bo'ladi.
- Qoidalar `Api/applications/applicationRules.ts` da.

### Hujjat identifikatori (3-ilova)

- Format: `TT–SOATO–YYYY–NNNN`, masalan `БР–1726280–2026–0001`.
- ID'ni faqat tizim beradi. U qo'lda kiritilmaydi va o'zgartirilmaydi.
- Yangi tahrir yangi ID oladi, eskisi arxivlanib, yangisi bilan bog'lanadi.
- Hujjat bir nechta hududni qamrasa, yuqoriroq darajadagi SOATO kodi olinadi.
- Generator: `Mocks/lib/documentId.ts`. Haqiqiy tizimda bu backend'ning ishi.

### Arizalar API (mock shartnomasi)

| Metod                | Yo'l                                         | Vazifasi                                                                                                                                         |
| -------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| GET                  | `/applications?q=&status=&page=&size=&sort=` | Ro'yxat: tashkilot o'zinikini, Markaz/GIS hammasini (boshqalarning qoralamasidan tashqari). `sort=waiting` — eng uzoq kutayotgan tepada (navbat) |
| GET                  | `/applications/stats`                        | Ko'rinadigan arizalar soni holat bo'yicha va muddati o'tganlari (`byStatus`, `overdueByStatus`)                                                  |
| POST                 | `/applications`                              | Qoralama yaratish (maydonlar ixtiyoriy, lekin berilgani to'g'ri bo'lishi kerak)                                                                  |
| GET / PATCH / DELETE | `/applications/:id`                          | O'qish / qoralamani tahrirlash / hech qachon yuborilmagan qoralamani o'chirish                                                                   |
| POST / DELETE / GET  | `/applications/:id/files[/:fileId]`          | Fayl yuklash (multipart: `kind`, `file`; har turdan bittasi) / o'chirish / yuklab olish                                                          |
| POST                 | `/applications/:id/actions`                  | Holat amali: `{ action, comment?, reasons? }`                                                                                                    |

- Ko'rishga ruxsat bo'lmagan ariza uchun 404 qaytadi (borligi ham oshkor qilinmaydi).
- `SUBMIT` to'liq bo'lmasa: 400 `SUBMIT_INCOMPLETE`, `errors.missing` — yetishmagan bandlar (`missingForSubmit`).
- `ACCEPT` da (Markaz qabul qilganda) hujjatga 3-ilova bo'yicha ID beriladi. Qayta qabul qilish va yuklashda ID o'zgarmaydi.
- `RETURN` (Markaz qaytarishi) da `reasons` majburiy — Nizomning 29-bandidagi sabablar (`RETURN_REASONS`).
  Bo'sh bo'lsa: 400 `REASON_REQUIRED`. Sabablar tarix yozuvida saqlanadi va tashkilotga ko'rsatiladi.
- Fayl cheklovlari (`FILE_RULES`) — taxmin, normativda ko'rsatilmagan.

### Markazda ko'rib chiqish (Nizom 27–29-bandlar)

- Navbat sahifasi `/review` — uch tab: yangi (`SUBMITTED`), GIS qaytargan (`GIS_RETURNED`), yuklashga tayyor
  (`APPROVED`). Qaysi tab ko'rinishi ruxsatga bog'liq (`CENTER_QUEUES` → `APPLICATION_REVIEW` /
  `APPLICATION_PUBLISH`). Navbatda eng uzoq kutayotgan ariza tepada.
- Ko'rib chiqish sahifasi `/review/:id`. Yangi arizada tekshiruv ro'yxati: Nizomning 29-bandidagi 4 ta sabab —
  har biri bitta band. Hammasi "mos" bo'lsa qabul qilinadi (ID beriladi), bitta "kamchilik" qaytarish uchun
  yetarli va u qaytarish dialogida sabab sifatida oldindan tanlanadi.
- Tizim faqat bor-yo'qligini biladi (`systemSignals`): maydon va fayllar. Mazmunini (raqamlar mos keladimi)
  xodim tekshiradi — fayllarni sahifaning o'zida ko'rish mumkin (`FilePreviewDialog`).
- Har bir band ostida dalil turadi (`CRITERION_EVIDENCE`): arizadagi qaysi qiymatlar qaysi fayl bilan
  solishtiriladi. Fayl band yonidan ochiladi — xodim boshqa sahifaga o'tmasdan qaror qiladi.
- Belgilar qoralamasi brauzerda saqlanadi (`Features/review/reviewDraft.ts`): xodim + ariza + holat vaqti
  bo'yicha. Ariza qayta yuborilsa, tekshiruv yangidan boshlanadi; qaror qilingach qoralama o'chiriladi.
- Markaz amallari faqat shu sahifada: ariza sahifasida Markaz uchun "Ko'rib chiqish" havolasi turadi.
- Qoidalar: `Api/applications/reviewRules.ts`, muddatlar: `Api/applications/deadlineRules.ts`.

### Xodimlarni ro'yxatdan o'tkazish (Nizom 19–21-bandlar, rahbar qarori 2026-12-11)

- Tashkilot admini (`EMPLOYEE_MANAGE`) xodimni yaratadi: ma'lumotlar, login, boshlang'ich parol va vakolat
  hujjati (tayinlash buyrug'i). Rol tanlanmaydi — yagona rol `ORG_EMPLOYEE` (ariza tayyorlash va yuborish).
- Xodim `PENDING` holatida Markazga boradi. Markaz (`EMPLOYEE_APPROVE`, hozircha `SYSTEM_ADMIN`) 2 ish kuni
  ichida tasdiqlaydi (`ACTIVE`) yoki sababini yozib rad etadi (`REJECTED`). Faqat `ACTIVE` tizimga kiradi:
  login `USER_PENDING` / `USER_REJECTED` qaytaradi.
- Admin kutayotgan yoki rad etilgan xodimni tuzatib qayta yuboradi: qaror o'chadi, muddat yangidan boshlanadi.
- Sahifa `/employees` ikkala rolga bitta: admin o'z tashkilotini, Markaz loyiha tashkilotlarining xodimlarini
  ko'radi. Qoidalar: `Api/employees/employeeRules.ts` (forma Zod sxemasi ham, mock server ham shundan).
- Rahbar qarori (2026-12-11, "hozircha"): login va boshlang'ich parolni tashkilot admini beradi (TZ B1 da — Markaz;
  haqiqiy tizimda — OneID/ERI). Tasdiqlovchi — tizim administratori (`SYSTEM_ADMIN`). Boshqa rolga o'tkazish
  uchun `Mocks/lib/rolePermissions.ts` da `EMPLOYEE_APPROVE` ni ko'chirish kifoya.

| Metod | Yo'l                                    | Vazifasi                                                                                                 |
| ----- | --------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| GET   | `/employees?status=&q=&organizationId=` | Ro'yxat; kutayotganlar eng eski yuborilgani tepada                                                       |
| GET   | `/employees/stats`                      | Ko'rinadigan xodimlar soni holat bo'yicha (`byStatus`), `organizationId` bilan ham                       |
| POST  | `/employees`                            | Yaratish (multipart: maydonlar, `password`, `document`) → `PENDING`. Login band: 409 `USERNAME_TAKEN`    |
| PUT   | `/employees/:id`                        | Tuzatib qayta yuborish; parol va hujjat berilmasa eskisi qoladi. Faol xodim: 403 `EMPLOYEE_NOT_EDITABLE` |
| POST  | `/employees/:id/decision`               | `{ decision: APPROVE / REJECT, comment? }`; rad etishda izoh majburiy (`COMMENT_REQUIRED`)               |
| GET   | `/employees/:id/document`               | Vakolat hujjatini yuklab olish                                                                           |

### Bildirishnomalar

- Voqea sodir bo'lganda "server" xabarni kimga tegishli bo'lsa o'shalarga yozadi (`Mocks/lib/notificationFanout.ts`):
  qabul qiluvchilar ruxsat va tashkilot bo'yicha aniqlanadi, amalni bajargan odamning o'ziga xabar bormaydi.
  - Markazga: yangi ariza, GIS qaytardi, GIS tasdiqladi (yuklash), xodim tasdiqqa yuborildi.
  - GIS ga: navbatga yangi ariza. Tashkilotga: qabul qilindi, qaytarildi, yuklandi, xodim tasdiqlandi/rad etildi,
    blokdan chiqarildi; yangi admin — xush kelibsiz xabari.
  - Muddat: bosqich muddati ertaga/bugun tugasa `DEADLINE_SOON`, o'tib ketsa `DEADLINE_OVERDUE` — ariza kimning
    navbatida bo'lsa o'shanga (`DEADLINE_HOLDER`). Ro'yxat so'ralganda hisoblanadi, kalit bo'yicha takrorlanmaydi
    (haqiqiy backend'da — rejalashtirilgan vazifa).
- Matn serverdan kelmaydi: `type` + `params` dan foydalanuvchi tilida yig'iladi (`notifications.types.*`).
- Qo'ng'iroqcha har 30 soniyada va oynaga qaytganda yangilanadi. Xabar bosilsa o'qilgan bo'ladi va tegishli
  sahifa ochiladi (`notificationPath`). Har bir foydalanuvchida eng yangi 100 tasi saqlanadi.

| Metod | Yo'l                           | Vazifasi                                                        |
| ----- | ------------------------------ | --------------------------------------------------------------- |
| GET   | `/notifications?unread=&size=` | Yangidan eskiga; `total` va `unread` (o'qilmaganlar soni) bilan |
| POST  | `/notifications/:id/read`      | O'qilgan deb belgilash (boshqaning xabari — 404)                |
| POST  | `/notifications/read-all`      | Hammasini o'qilgan qilish                                       |

### Bosh sahifa ko'rsatkichlari (Nizom 10-band, TZ 4.1.3.2)

- Markaz muddatlar monitoringini olib boradi (Nizom 10-band) — shuning uchun asosiy ko'rsatkich bosqichlarning
  Nizomdagi muddatga rioyasi: yuborish 10 ish kuni (26-band), Markaz tahlili 3 (27), fazoviy ma'lumotlar 5 (31),
  bazaga joylash 1 (32), xodimni ro'yxatdan o'tkazish 2 (21).
- Ta'riflar `Api/analytics/analyticsRules.ts` da: "kelib tushgan" — birinchi yuborish, "hisobga olingan" — birinchi
  qabul (ID berilgan), "qaytarilgan" — har bir `RETURN`. Bosqich davrda **yakunlangani** bo'yicha hisoblanadi;
  hozir ochiq va muddati o'tganlar alohida (`overdueNow`). Bloklanib to'xtagan bosqich kechikish emas.
- Raqamlar foydalanuvchi ko'ra oladigan arizalar ustida (`canView`): tashkilot — o'zinikini, Markaz — hammasini.
  Qaysi blok chiqishi `Features/analytics/analyticsSections.ts` da (ruxsat bo'yicha). Tashkilotlar kesimi — faqat
  `REPORT_READ` (Markaz va rahbar). GIS — faqat reyestr ko'rsatkichlari.
- Davr: joriy oy, chorak (standart) yoki yil — kalendar boshidan bugungacha; taqqoslash undan oldingi teng
  uzunlikdagi davr bilan. Hisobot davriyligi hozircha bizning qarorimiz (rahbar: backend kelganda o'zgartirsa bo'ladi).
  Oldingi qiymat 5 dan kichik bo'lsa foiz o'zgarish ko'rsatilmaydi.
- Diagramma ranglari entity'ga bog'langan (`--chart-1..3`, `Features/analytics/series.ts`): kelib tushgan — ko'k,
  qaytarilgan — to'q sariq, hisobga olingan — yashil-moviy. Rang ko'rlikka tekshirilgan; har diagrammada qiymat
  yozilgan va jadval ko'rinishi bor (`ChartCard`).

| Metod | Yo'l                                       | Vazifasi                                                                                           |
| ----- | ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| GET   | `/analytics/summary?from=&to=&regionCode=` | Davr ko'rsatkichlari, trend, kesimlar, bosqichlar. Noto'g'ri davr/viloyat: 400 `VALIDATION_FAILED` |

### Yig'ma hisobot (Nizom 10-band, TZ 4.1.4.1 12-band)

- `/reports` sahifasi, faqat `REPORT_READ` (Markaz mutaxassisi, rahbar). Davr: oy (`2026-11`), chorak (`2026-Q4`)
  yoki yil (`2026`), tizim ishga tushgan 2026 yildan boshlab. Standart — oxirgi tugagan oy. Davriylik va shakl
  normativda yo'q — bizning qarorimiz; Milliy qo'mita shabloni kelsa jadvallar qayta tuziladi.
- Tugamagan davr bugun bilan kesiladi va oldingi davrning shu qismi bilan taqqoslanadi (1–12 dekabr ↔ 1–12 noyabr).
  Tugagan davr oldingi to'liq davr bilan taqqoslanadi.
- Bo'limlar: asosiy ko'rsatkichlar, hududlar, hujjat turlari, muddatlarga rioya, qaytarish sabablari, tashkilotlar
  va muddat buzilishlari ro'yxati. Ta'riflar bosh sahifadagi bilan bir xil (`analyticsRules`), kesimlar
  `Api/reports/reportRules.ts` da. Tashkilotga faqat yuborish muddati (26-band) yoziladi — Markaz va GIS
  kechikishlari unga tegishli emas.
- Ekrandagi jadval ham, Excel fayli ham bitta modeldan quriladi (`Features/reports/reportTables.ts`), shuning uchun
  raqamlar farq qilmaydi.
- Eksport:
  - Excel — `write-excel-file`, faqat tugma bosilganda yuklanadi. 4.1.1 versiyada qotirilgan: keyingi versiyalari
    audit ogohlantirishi bor qaramlik olib keladi.
  - PDF — brauzerning chop etish oynasi ("PDF sifatida saqlash"). Ilova qobig'i `print:hidden`, A4 uslubi
    `index.css` da. Kirill va lotin matni o'z shriftlari bilan chiqadi, alohida PDF kutubxonasi kerak emas.

| Metod | Yo'l                                   | Vazifasi                                                                                  |
| ----- | -------------------------------------- | ----------------------------------------------------------------------------------------- |
| GET   | `/reports/consolidated?period=2026-11` | Yig'ma hisobot. 403 `FORBIDDEN`; noto'g'ri yoki kelajakdagi davr: 400 `VALIDATION_FAILED` |

### Filtrlar

- Qo'shimcha filtrlar sahifa tepasida emas, filtr tugmasi ortidagi oynada (`FilterPopover`). Tugmadagi
  belgi faol filtrlar sonini ko'rsatadi. Qiymat tanlanishi bilan qo'llanadi va URL'da saqlanadi.
- Variantlari ko'p ro'yxatlar (tashkilotlar — yuzlab) uchun qidiruvli select: `SearchSelect` (cmdk).

### Tashkilotlar (Nizom 19–25-bandlar, rahbar qarori 2026-12-11)

- Tizim administratori (`ORGANIZATION_MANAGE`) tashkilotni ro'yxatga oladi va bir vaqtda uning **yagona** adminini
  yaratadi. Bu admin darhol faol — tasdiqni Markazning o'zi bergan.
- Admin tashkilot xati asosida almashtiriladi: tashkilotning faol xodimi admin qilinadi yoki yangi akkaunt
  yaratiladi. Xat yangi adminning hujjati sifatida saqlanadi, eski admin `DEACTIVATED` bo'ladi (kira olmaydi).
- Bloklash sababi majburiy. Bloklangan tashkilot xodimlari kira olmaydi (`USER_BLOCKED`), ochiq sessiyalari
  yopiladi, arizalari `BLOCKED` holatiga o'tadi (yuqoriga qarang).
- Qoidalar: `Api/organizations/organizationRules.ts`.

| Metod       | Yo'l                                         | Vazifasi                                                                                            |
| ----------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| GET         | `/organizations?type=&status=&soatoCode=&q=` | Ro'yxat (admin, hisoblagichlar bilan). Barcha tashkilotlar bilan ishlaydiganlarga, aks holda 403    |
| POST        | `/organizations`                             | Ro'yxatga olish: maydonlar + `admin`. Band STIR: 409 `TIN_TAKEN`, admin xatolari `admin.*` kalitida |
| GET / PATCH | `/organizations/:id`                         | O'qish / tahrirlash (nomi arizalardagi nusxada ham yangilanadi)                                     |
| POST        | `/organizations/:id/block`, `/unblock`       | `{ reason }` (majburiy) / bo'sh                                                                     |
| POST        | `/organizations/:id/admin`                   | Admin almashtirish (multipart: `mode`, `letter`, `employeeId` yoki yangi shaxs maydonlari)          |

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
