# DSHK-GAT — Davlat shaharsozlik geoaxborot tizimi (frontend)

Shaharsozlik hujjatlari bo'yicha ariza jarayoni: **Loyiha tashkiloti → Markaz → GIS → Markaz**.

## Ishga tushirish

```bash
npm install
npm run dev      # http://localhost:5173
```

Backend hali yo'q, shuning uchun so'rovlarga mock backend (MSW) javob beradi. Ma'lumotlar brauzerda
(IndexedDB) saqlanadi. Login sahifasidagi **"Demo ma'lumotlarni tiklash"** tugmasi ularni boshlang'ich
holatga qaytaradi.

### Demo akkauntlar

| Rol                      | Login       | Parol            |
| ------------------------ | ----------- | ---------------- |
| Tizim administratori     | `admin`     | `Admin@2026`     |
| Markaz mutaxassisi       | `markaz`    | `Markaz@2026`    |
| GIS mutaxassisi          | `gis`       | `Gis@2026`       |
| Tashkilot administratori | `tashkilot` | `Tashkilot@2026` |
| Tashkilot xodimi         | `xodim`     | `Xodim@2026`     |

## Buyruqlar

| Buyruq                               | Vazifasi                   |
| ------------------------------------ | -------------------------- |
| `npm run dev`                        | Dev server                 |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript        |
| `npm test`                           | Vitest                     |
| `npm run build`                      | Production build (`dist/`) |

## Muhit o'zgaruvchilari

`.env.example` ga qarang. Haqiqiy backend ulanganda `VITE_USE_MOCKS=false` va `VITE_API_URL=<manzil>`.

## Hujjatlar

- [ARCHITECTURE.md](ARCHITECTURE.md) — tuzilma, qoidalar, domen
- [AGENTS.md](AGENTS.md) — ishlash qoidalari va ochiq savollar
- [docs/normativ/](docs/normativ/) — TZ, Nizom, Talablar, ID tartibi
