# EndoCare

- Členovia tímu: Tomáš Pytel
- Použité technológie: Next.js / ASP.NET / PostgreSQL

## Spustenie cez Docker

Skopíruj `.env.example` do `.env` a doplň vlastné hodnoty. Potom v koreňovom adresári projektu spusti:

```bash
docker compose up --build
```

## Číselníky

Číselníky MKCH-10 a ŠÚKL sú v git submodule `ciselniky` (repozitár `mi-ciselniky`). Pri klonovaní projektu použi:

```bash
git clone --recurse-submodules <URL-repozitára>
```

Ak už projekt máš naklonovaný:

```bash
git submodule update --init
```

Vygenerované SQL je súčasťou repozitára, takže na spustenie aplikácie Python netreba. Na jeho pregenerovanie v PowerShelli:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r tools/ciselniky/requirements.txt
python tools/ciselniky/import_ciselniky.py
```

Pri dostupnosti novej verzie číselníkov aktualizuj submodule, pregeneruj SQL a commitni aktualizáciu submodule aj vygenerovaný súbor:

```bash
git submodule update --remote ciselniky
python tools/ciselniky/import_ciselniky.py
```

Import SQL do už bežiacej databázy:

```bash
docker cp backend/backend/Schema/endocare_ciselniky.sql endocare-postgres:/tmp/ciselniky.sql
docker exec endocare-postgres psql -U endocare -d endocare -v ON_ERROR_STOP=1 -f /tmp/ciselniky.sql
```

Výber liekov je obmedzený na ATC skupiny definované v `ATC_PREFIXES` v skripte.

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
NEXT_PUBLIC_API_URL=http://localhost:8080
```

Súbor je ignorovaný Gitom a nesmie sa commitovať. Potom v adresári `frontend/` spusti:

```bash
npm install
npm run dev
```

Backend musí bežať na adrese nastavenej v `NEXT_PUBLIC_API_URL` (napr. cez Docker Compose). CORS na backende povoľuje `http://localhost:3000` a `http://localhost:3001`.
