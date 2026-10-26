# EndoCare

- Členovia tímu: Tomáš Pytel
- Použité technológie: Next.js / ASP.NET / PostgreSQL

## Spustenie cez Docker

Skopíruj `.env.example` do `.env` a doplň vlastné hodnoty. Potom v koreňovom adresári projektu spusti:

```bash
docker compose up --build
```

## Testovacie účty

| E-mail | Heslo |
| --- | --- |
| doctor1@endocare.local | Test123! |
| doctor2@endocare.local | Test123! |
| nurse@endocare.local | Test123! |
| reception@endocare.local | Test123! |

Ide o syntetické testovacie dáta. Seed sa načíta iba pri inicializácii prázdneho PostgreSQL volume; na opätovné načítanie treba odstrániť volume príkazom `docker compose down -v` (tým sa zmažú aj uložené dáta).

## Lokálne spustenie frontendu (vývoj)

V adresári `frontend/` vytvor súbor `.env.local` s obsahom:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080
```

Súbor je ignorovaný Gitom a nesmie sa commitovať. Potom v adresári `frontend/` spusti:

```bash
npm install
npm run dev
```

Backend musí bežať na adrese nastavenej v `NEXT_PUBLIC_API_URL` (napr. cez Docker Compose). CORS na backende povoľuje `http://localhost:3000` a `http://localhost:3001`.
