# EndoCare

- Členovia tímu: Tomáš Pytel
- Použité technológie: Next.js / ASP.NET / PostgreSQL

## Spustenie cez Docker

Skopíruj `.env.example` do `.env` a doplň vlastné hodnoty. Potom v koreňovom adresári projektu spusti:

```bash
docker compose up --build
```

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
