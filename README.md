# EndoCare

- Členovia tímu: Tomáš Pytel
- Použité technológie: Next.js / ASP.NET / PostgreSQL

## Spustenie cez Docker

Skopíruj `.env.example` do `.env` a doplň vlastné hodnoty. Potom v koreňovom adresári projektu spusti:

```bash
docker compose up --build
```

## Číselníky

Číselníky sú súčasťou repozitára ako SQL súbor `backend/backend/Schema/endocare_ciselniky.sql`. Načíta sa automaticky pri inicializácii prázdnej databázy, takže na spustenie aplikácie netreba nič sťahovať.

| Číselník            | Verzia     | Zdroj |
| ------------------- | ---------- | ----- |
| MKCH-10 (diagnózy)  | 2026-01-01 | NCZI  |
| Zoznam liekov       | 2026-10-01 | ŠÚKL  |

Výber liekov je obmedzený na ATC skupiny H01, H02, H03, H05, A10, M05 a A11CC.

Import SQL do už bežiacej databázy:

```bash
docker cp backend/backend/Schema/endocare_ciselniky.sql endocare-postgres:/tmp/ciselniky.sql
docker exec endocare-postgres psql -U endocare -d endocare -v ON_ERROR_STOP=1 -f /tmp/ciselniky.sql
```

## Testovacie účty

| E-mail                   | Heslo     |
| ------------------------ | --------- |
| admin@endocare.local     | Admin123! |
| doctor1@endocare.local   | Test123!  |
| doctor2@endocare.local   | Test123!  |
| nurse@endocare.local     | Test123!  |
| reception@endocare.local | Test123!  |

Ide o syntetické testovacie dáta. Seed sa načíta iba pri inicializácii prázdneho PostgreSQL volume; na opätovné načítanie treba odstrániť volume príkazom `docker compose down -v` (tým sa zmažú aj uložené dáta).

## Lokálne spustenie frontendu (vývoj)

V adresári `frontend/` vytvor súbor `.env.local` s obsahom:

```env
BACKEND_URL=http://localhost:8080
```

Súbor je ignorovaný Gitom a nesmie sa commitovať. Potom v adresári `frontend/` spusti:

```bash
npm install
npm run dev
```

Backend musí bežať na adrese nastavenej v `BACKEND_URL` (napr. cez Docker Compose). Prehliadač volá API cez doménu frontendu (`/api/v1/...`) a Next.js požiadavky prepošle na backend. Po zmene `BACKEND_URL` treba frontend znova zostaviť, pri vývoji reštartovať `npm run dev`.
