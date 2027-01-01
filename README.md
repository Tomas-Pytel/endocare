# EndoCare

Webová aplikácia pre endokrinologickú ambulanciu. Pokrýva návštevu pacienta od objednania cez čakáreň, odbery a vyšetrenie až po lekársku správu.

Pacienti v databáze sú vymyslení a referenčné rozsahy nie sú klinicky overené. Aplikácia nie je určená na reálnu prevádzku.

**[Živá ukážka](https://endocare-lac.vercel.app/prihlasenie)**: na prihlasovacej stránke si vyber rolu, heslo netreba zadávať. Zmena hesla a úpravy používateľov sú v nej vypnuté.

![Čakáreň s čakacími dobami a zoznamom prítomných pacientov](docs/screenshots/cakaren.png)

**Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS, MUI, React Hook Form, Zod<br>
**Backend:** ASP.NET Core (.NET 10), Entity Framework Core, PostgreSQL 17<br>
**Infraštruktúra:** Docker Compose, GitHub Actions

## Čo aplikácia robí

| Rola     | Práca v aplikácii                                                                                                                 |
| -------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Recepcia | eviduje pacientov a súhlasy, objednáva termíny, zaraďuje do čakárne                                                               |
| Sestra   | to isté čo recepcia, navyše zapisuje vitálne hodnoty, laboratórne žiadanky, odbery a výsledky                                     |
| Lekár    | vedie vyšetrenie, vyberá diagnózy (MKCH-10) a lieky (ŠÚKL), sleduje vývoj hormónov v grafe, uzatvára správu a exportuje ju do PDF |
| Admin    | spravuje používateľov a prezerá audit log                                                                                         |

| Karta pacienta (lekár)                                                                 | Kalendár (recepcia)                                                            |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| ![Karta pacienta s grafom TSH a predpismi liekov](docs/screenshots/karta-pacienta.png) | ![Kalendár s termínmi lekára na vybraný deň](docs/screenshots/kalendar.png)    |
| **Lekárska správa (lekár)**                                                            | **Audit log (admin)**                                                          |
| ![Náhľad uzavretej lekárskej správy](docs/screenshots/lekarska-sprava.png)             | ![Audit log s filtrami a záznamami o prístupe](docs/screenshots/audit-log.png) |

## Zaujímavé časti riešenia

- **Oprávnenia kontroluje backend.** Endpointy sú obmedzené podľa roly a správu môže upraviť len lekár priradený k návšteve. Pri každej požiadavke sa overí aj to, či je účet stále aktívny a či sa mu nezmenila rola, takže zablokovanie platí hneď, nie až po vypršaní tokenu.
- **JWT je v HttpOnly cookie.** Ochrana proti XSS.
- **Uzavretá lekárska správa sa neprepisuje.** Pridanie dodatku vytvorí novú verziu s odkazom na predchádzajúcu správu.
- **Audit log sa dá iba dopĺňať.** `UPDATE` a `DELETE` nad ním zamietne databázový trigger. Zaznamenáva aj čítanie zdravotných záznamov a neúspešné prihlásenia.
- **Jeden termín nemožno obsadiť dvakrát.** Súbežné rezervácie rieši čiastočný unikátny index v PostgreSQL a API v takom prípade vráti 409.
- **Výsledky sa porovnávajú s normou pri zápise.** Trigger vyberie referenčný rozsah podľa veku a pohlavia a uloží ho k výsledku. Neskoršia zmena normy tak staré výsledky neovplyvní.

CI pri každom pushi do `main` a `development` a pri pull requestoch spustí lint a build frontendu a build a testy backendu. Automatické testy zatiaľ pokrývajú len vytváranie a overovanie JWT.

## Spustenie

Potrebný je Docker. Skopíruj `.env.example` do `.env`, doplň vlastné hodnoty a v koreňovom adresári spusti:

```bash
docker compose up --build
```

Aplikácia beží na http://localhost:3000. Databáza sa pri prvom spustení naplní číselníkmi a testovacími dátami.

| Rola     | E-mail                   | Heslo     |
| -------- | ------------------------ | --------- |
| Admin    | admin@endocare.local     | Admin123! |
| Lekár    | doctor1@endocare.local   | Test123!  |
| Lekár    | doctor2@endocare.local   | Test123!  |
| Sestra   | nurse@endocare.local     | Test123!  |
| Recepcia | reception@endocare.local | Test123!  |

Testovacie dáta sa načítajú iba do prázdnej databázy. Do pôvodného stavu ju vrátiš cez `docker compose down -v` a nové spustenie. Príkaz zmaže všetky uložené dáta.

## Vývoj

### Frontend

V adresári `frontend/` vytvor súbor `.env.local`:

```env
BACKEND_URL=http://localhost:8080
```

Potom tam spusti:

```bash
npm install
npm run dev
```

Backend musí bežať na adrese z `BACKEND_URL`, napríklad cez Docker Compose. Ak máš spustený celý Compose, port 3000 je obsadený jeho frontendom. Po zmene `BACKEND_URL` treba `npm run dev` reštartovať, pri produkčnej verzii frontend znova zostaviť.

### Testy backendu

```bash
cd backend
dotnet test
```

### Číselníky

| Číselník           | Verzia     | Zdroj |
| ------------------ | ---------- | ----- |
| MKCH-10 (diagnózy) | 2026-01-01 | NCZI  |
| Zoznam liekov      | 2026-10-01 | ŠÚKL  |

Lieky sú obmedzené na ATC skupiny H01, H02, H03, H05, A10, M05 a A11CC. Import do už bežiacej databázy:

```bash
docker cp backend/backend/Schema/endocare_ciselniky.sql endocare-postgres:/tmp/ciselniky.sql
docker exec endocare-postgres psql -U endocare -d endocare -v ON_ERROR_STOP=1 -f /tmp/ciselniky.sql
```
