# NF-03 – syntetickí pacienti

Skript vytvorí 10 000 fiktívnych pacientov na overenie požiadavky NF-03
(hľadanie pacienta podľa priezviska do 1 sekundy). Záznamy sú označené e-mailom
vo formáte `nf03-<číslo>@example.invalid`; nejde o skutočné ani klinicky overené údaje.

## Spustenie

Príkaz spustite v Git Bashi; Windows PowerShell nepodporuje presmerovanie `<`.

```sh
docker exec -i endocare-postgres psql -U endocare -d endocare < tools/nf03/generate_patients.sql
```

## Zmazanie

Príkaz spustite v Git Bashi; Windows PowerShell nepodporuje presmerovanie `<`.

```sh
docker exec -i endocare-postgres psql -U endocare -d endocare < tools/nf03/delete_patients.sql
```

## Kontrola počtu

```sql
SELECT count(*) FROM patient WHERE email LIKE 'nf03-%@example.invalid';
```

## Výsledok merania
