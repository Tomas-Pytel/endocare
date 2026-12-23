# Číselníky pre semestrálnu prácu – Medicínska informatika

Aktuálne verzie číselníkov, ktoré sa v semestrálnej práci importujú do
databázy NIS. Súbory sú **presne tie, ktoré zverejňuje zdroj** (NCZI, ŠÚKL,
MZ SR) – s pôvodnými názvami, ZIP archívy sú len rozbalené. Repozitár sa
priebežne dopĺňa o nové verzie, staré verzie zostávajú zachované – prehľad
je v [VERZIE.md](VERZIE.md).

| Priečinok (`data/aktualne/…`) | Zdroj a pôvodný súbor | Na čo sa v NIS použije |
|---|---|---|
| [`mkch10/`](data/aktualne/mkch10/) | NCZI – [MKCH-10](https://www.nczisk.sk/Standardy-v-zdravotnictve/Pages/Medzinarodna-klasifikacia-chorob-MKCH-10.aspx), súbor XLS | diagnózy |
| [`sukl_zoznam_liekov/`](data/aktualne/sukl_zoznam_liekov/) | ŠÚKL – [`Zoznam_liekov/zoznam_liekov_aktualny.zip`](https://www.sukl.sk/verejne/Zoznam_liekov/) | lieky, ATC, predpis, sklad |
| [`sukl_zoznam_zdravotnickych_pomocok/`](data/aktualne/sukl_zoznam_zdravotnickych_pomocok/) | ŠÚKL – [`Zoznam_Zdravotnickych_pomocok/zoznam_zp_aktualny.xlsx`](https://www.sukl.sk/verejne/Zoznam_Zdravotnickych_pomocok/) | zdravotnícke pomôcky |
| [`mzsr_kategorizacia_liekov/`](data/aktualne/mzsr_kategorizacia_liekov/) | MZ SR – [Zoznam kategorizovaných liekov](https://www.health.gov.sk/?zoznam-kategorizovanych-liekov), `lieky<RRRRMM>.zip` | úhrada poisťovňou, doplatok, obmedzenia predpisu |

Ktoré číselníky použijete, závisí od zamerania vašej práce.

## Štruktúra a verzie

```
README.md                       tento popis
VERZIE.md                       prehľad verzií
data/
  aktualne/                     najnovšia verzia každého číselníka
    mkch10/
    sukl_zoznam_liekov/
    sukl_zoznam_zdravotnickych_pomocok/
    mzsr_kategorizacia_liekov/
  archiv/                       všetky verzie – nikdy sa nemenia ani nemažú
    mkch10/2026-01-01/
    mkch10/2027-01-01/
    sukl_zoznam_liekov/2026-10-01/
    ...
  verzie.csv                    zoznam všetkých verzií (strojovo čitateľný)
```

- **Verzia** je dátum: pri MKCH-10 a kategorizácii dátum, od ktorého
  číselník platí, pri zoznamoch ŠÚKL dátum, ku ktorému ich ŠÚKL zverejnil.
  Nová verzia vznikne len vtedy, keď sa obsah zmenil.
- **Priečinky** v `data/aktualne/` sa nemenia. **Názvy súborov** sú pôvodné –
  ak zdroj dáva do názvu dátum (MKCH-10, kategorizácia), s novou verziou sa
  zmení aj názov. Súbor preto vo svojom skripte hľadajte podľa začiatku
  názvu (napr. `cast_I_abc_zoznam_liekov_*.xlsx`), nie podľa celého názvu.
- `data/verzie.csv` má stĺpce `ciselnik`, `verzia`, `platne_od`, `stiahnute`,
  `zdroj`, `subory`, `sha256` – váš importný skript z neho zistí, ktorú
  verziu importuje a či sa od posledného importu niečo zmenilo.
- Každé vydanie repozitára má v gite značku (tag) v tvare `vRRRR-MM-DD`.

Na testovanie aktualizácie číselníka vo vašom NIS sa hodí MKCH-10: najprv
naimportujte `data/archiv/mkch10/2026-01-01/`, potom `data/archiv/mkch10/2027-01-01/`
(rovnaké kódy, 48 diagnóz má zmenený názov).

## Ako repozitár použiť

**Ako submodul** – odporúčané, nové verzie získate jedným príkazom:

```sh
git submodule add https://gitlab.kicon.fri.uniza.sk/medicinska-informatika1/mi-ciselniky.git ciselniky
git commit -m "Číselníky ako submodul"

# keď vyjde nová verzia
git submodule update --remote ciselniky
git commit -am "Aktualizácia číselníkov"
```

Kto klonuje váš repozitár, použije `git clone --recurse-submodules`
(alebo po klonovaní `git submodule update --init`). Ak chcete zostať pri
konkrétnom vydaní, prepnite submodul na jeho značku
(`cd ciselniky && git checkout v2026-10-31`) a zmenu commitnite.

**Kópiou** – stačí skopírovať potrebné súbory do vášho repozitára.
V README vašej práce uveďte verziu z `VERZIE.md`.

Import do databázy robí váš skript – vyberie potrebné hárky, stĺpce
a riadky a uloží ich do vašich tabuliek. Na čítanie súborov:
`pandas`, `openpyxl` (XLSX) a `xlrd` (XLS) v Pythone, Apache POI v Jave,
ExcelDataReader alebo NPOI v .NET, `xlsx` (SheetJS) v Node.js.

## MKCH-10 (`mkch10/`)

- **Zdroj:** NCZI – [Štandardy v zdravotníctve – MKCH-10](https://www.nczisk.sk/Standardy-v-zdravotnictve/Pages/Medzinarodna-klasifikacia-chorob-MKCH-10.aspx),
  tam je aj zoznam zmien oproti predchádzajúcej verzii (PDF)
- **Nová verzia** vychádza spravidla s účinnosťou od 1. januára.

`Medzinarodna_klasifikacia_chorob_<DDMMRRRR>.xls` – prvý hárok `MKCH 10`
je prehľad kapitol, každá ďalšia kapitola je na samostatnom hárku
(`A00-B99`, `C00-D48`, …, spolu 22). Stĺpce hárku kapitoly:

| Stĺpec | Obsah | Príklad |
|---|---|---|
| `Kód diagnózy` | kód | `J06.9` |
| `Nazov` | názov diagnózy | Akútna infekcia horných dýchacích ciest, bližšie neurčená |
| `Doplňujúce informácie` | čo sem patrí / nepatrí, synonymá (viac riadkov) | Chrípková infekcia … |

Pozor, nie každý riadok je diagnóza, ktorú môže lekár vybrať:

| Tvar kódu | Význam | Príklad |
|---|---|---|
| `X00-X99` | kapitola alebo skupina (rozsah) | `J00-J06` |
| končí `-` | kategória, ktorá má podkódy | `J06.-` |
| bez pomlčky | konkrétna diagnóza | `J06.9`, `J00` |
| obsahuje `*` alebo `†` | dvojité kódovanie (príčina † a prejav *) | `F00.0*` |

## Zoznam liekov ŠÚKL (`sukl_zoznam_liekov/`)

- **Zdroj:** ŠÚKL – [verejné úložisko dát](https://www.sukl.sk/verejne/Zoznam_liekov/),
  vychádza mesačne (staršie mesiace sú v tom istom priečinku)
- **Vyhľadávanie liekov a písomné informácie pre používateľov:** [sukl.sk](https://www.sukl.sk)

| Súbor | Obsah |
|---|---|
| `zoznam_liekov.xlsx` | všetky registrované lieky, jeden riadok je jedno **balenie** (asi 55 000) |
| `atc.xls` | celý strom ATC s anglickým (`Expr2`) aj slovenským (`Expr3`) názvom, kód v `Expr1` |
| `firmy.xls` | držitelia registrácie (`fir_kod`, `fir_nazov`, adresa) |
| `staty.xls` | štáty (`Kod`, `Názov`) |
| `indikacne_skupiny.xls` | indikačné skupiny (`Kod IS`, `Názov IS`) |
| `typy_registracii.xls` | typy registrácie (`Kod`, `Typ registrácie`) |
| `vydaje.xls` | spôsob výdaja (`Kod`, `Spôsob výdaja`) |

Stĺpce `zoznam_liekov.xlsx`:

| Stĺpec | Obsah | Príklad | Číselník |
|---|---|---|---|
| `ŠÚKL kód` | kód balenia | `0018A` | |
| `Názov` | názov lieku | Paracetamol B. Braun 10 mg/ml | |
| `Doplnok` | lieková forma, sila, veľkosť a druh balenia | sol inf 10x50 ml/500 mg (fľ.LDPE) | |
| `lie_sila`, `lie_balenie` | sila lieku, počet kusov | 10 mg/1 ml, 10 | |
| `Kód držiteľa` | držiteľ registrácie | `BME` | `firmy.xls` |
| `Kód štátu` | štát držiteľa | `DE` | `staty.xls` |
| `ATC kód`, `atc_nazov_sk` | ATC účinnej látky | `N02BE01` Paracetamol | `atc.xls` |
| `Indikačná skupina` | indikačná skupina | `07` | `indikacne_skupiny.xls` |
| `Registračné číslo` | registračné číslo | `07/0159/12-S` | |
| `Exspirácia` | čas použiteľnosti | `24` | |
| `Výdaj` | spôsob výdaja (`R` – na predpis, `F` – bez predpisu) | `R` | `vydaje.xls` |
| `Typ registrácie` | typ registrácie | `DCP` | `typy_registracii.xls` |
| `Dátum registrácie` | dátum registrácie | 2012-03-21 | |
| `Platnosť do (…)` | `D` – neobmedzená, `P` – žiadosť o predĺženie, inak dátum | `D` | |
| `Bezpečnostný prvok` | bezpečnostný prvok na obale | Áno | |
| `pod_kod` | cesta podania (napr. `ora` – perorálne, `ive` – intravenózne) | `ive` | |
| `form_kod` | lieková forma | `SOL INF` | čiastočne `cast_D_skr_liek_for.xlsx` z kategorizácie |

### ATC

ATC (WHO) triedi účinné látky do 5 úrovní; nadradenú skupinu kódu získate
z jeho začiatku. Popis klasifikácie:
[WHO – Structure and principles](https://atcddd.fhi.no/atc/structure_and_principles/).

| Úroveň | Dĺžka kódu | Príklad (`atc.xls`) |
|---|---|---|
| 1. anatomická skupina | 1 | `N` – Centrálna nervová sústava |
| 2. terapeutická skupina | 3 | `N02` – Analgetiká |
| 3. farmakologická podskupina | 4 | `N02B` – Iné analgetiká a antipyretiká |
| 4. chemická podskupina | 5 | `N02BE` – Anilidy |
| 5. chemická látka | 7 | `N02BE01` – Paracetamol |

## Zoznam zdravotníckych pomôcok ŠÚKL (`sukl_zoznam_zdravotnickych_pomocok/`)

- **Zdroj:** ŠÚKL – [verejné úložisko dát](https://www.sukl.sk/verejne/Zoznam_Zdravotnickych_pomocok/),
  vychádza mesačne

`zoznam_zp_aktualny.xlsx` má hárky:

| Hárok | Obsah |
|---|---|
| `ZP` | pomôcky: `Skupina ZP`, `Kód`, `Názov`, `Doplnok`, `Názov výrobcu`, `Štát`, `Kód výrobcu`, `Splnomocnenec`, `Zaradenie`, `Basic UDI-DI/Eudamed DI` |
| `HS` | výrobcovia (`Kód HS`, `Názov HS`, `Štát`, `Adresa`) |
| `Štáty` | štáty |
| `Zaradenie` | rizikové triedy (`I`, `IIa`, `IIb`, `III`, diagnostika in vitro …) |

## Kategorizované lieky MZ SR (`mzsr_kategorizacia_liekov/`)

- **Zdroj:** MZ SR – [Zoznam kategorizovaných liekov](https://www.health.gov.sk/?zoznam-kategorizovanych-liekov),
  vychádza mesačne s platnosťou od 1. dňa mesiaca
- **Čo to je:** lieky, ktoré **uhrádza zdravotná poisťovňa**, s cenou,
  úhradou a doplatkom pacienta a s obmedzeniami, kto a pri akej diagnóze
  ich smie predpísať na úhradu. Liek spárujete so zoznamom ŠÚKL cez kód
  ŠÚKL (stĺpec `Kód`).

| Súbor | Obsah |
|---|---|
| `cast_A_zoznam_liekov_N_k_<dátum>.xlsx` | časť A – zoznam podľa ATC (riadok referenčnej skupiny, pod ním jej lieky) |
| `cast_B_ind_obmedzenia_k_<dátum>.docx` | časť B – znenie indikačných obmedzení |
| `cast_C_vysvetlivky_skratiek.xlsx` | časť C – vysvetlivky skratiek a stĺpcov |
| `cast_D_skr_liek_for.xlsx` | časť D – skratky liekových foriem (slovenský a latinský názov) |
| `cast_E_kody_ATC.xlsx` | časť E – kódy ATC skupín |
| `cast_F_staty_vyrob.xlsx` | časť F – štáty držiteľov registrácie |
| `cast_G_skr_vyrob.xlsx` | časť G – skratky držiteľov registrácie |
| `cast_H_skr_lek.docx` | časť H – skratky odborností lekárov |
| `cast_I_abc_zoznam_liekov_N_k_<dátum>.xlsx` | časť I – abecedný zoznam liekov, doplnok rozdelený na formu, silu a balenie |
| `cast_J_Zoznam-uhradovych-skupin.xlsx` | časť J – úhradové skupiny |
| `ind_obmedzenia_kody_k_<dátum>.xlsx`, `zoznam_IO_k_<dátum>.xlsx`, `zoznam_IO_po_produktoch_k_<dátum>.xlsx` | indikačné obmedzenia s kódmi, ATC, diagnózami a odbornosťami |

Dôležité stĺpce časti I: `Kód` (kód ŠÚKL), `ATC`, `Názov`, `Doplnok`,
`Konečná c.` (maximálna cena v lekárni), `ÚZP` (úhrada poisťovne), `DOP`
(doplatok pacienta), `PO` (preskripčné obmedzenie – skratky odborností
lekárov, ktorí smú liek predpísať na úhradu, vysvetlené v časti H),
`IO` a `Kód IO` (indikačné obmedzenie).

## Výber podľa zamerania práce (napr. stomatológia)

Zoznam ŠÚKL obsahuje všetky registrované lieky. Oficiálny zoznam „liekov
pre stomatológiu" neexistuje – výber je rozhodnutie vášho návrhu. Filtruje
sa nad stĺpcami `zoznam_liekov.xlsx`, malé súbory v tom istom priečinku
vysvetľujú ich kódy:

| Chcem vybrať | Stĺpec `zoznam_liekov.xlsx` | Význam kódov | Príklad (balení) |
|---|---|---|---|
| skupinu liekov alebo látku | `ATC kód` – začiatok kódu | `atc.xls` | `A01` stomatologiká (24), `N01B` lokálne anestetiká (139) |
| indikačnú skupinu | `Indikačná skupina` | `indikacne_skupiny.xls` | `95` STOMATOLOGICA (7) |
| lieky na predpis alebo bez neho | `Výdaj` | `vydaje.xls` | `R`, `Rx`, `Rb` na predpis; `F` bez predpisu (4 252) |
| cestu podania | `pod_kod` | skratky, napr. `ora` – perorálne | `ora` (40 248) |
| liekovú formu | `form_kod` | `cast_D_skr_liek_for.xlsx` v kategorizácii (čiastočne) | `TBL FLM` (20 991) |
| lieky s platnou registráciou | `Platnosť do (…)` | `D` – neobmedzená, `P` – žiadosť o predĺženie, inak dátum | `D` (46 344) |
| lieky uhrádzané poisťovňou | `ŠÚKL kód` je v stĺpci `Kód` časti I kategorizácie | zoznam MZ SR | 4 524 |

Postup:

1. Otvorte `zoznam_liekov.xlsx` v Exceli, zapnite filter (*Údaje – Filter*)
   a vyskúšajte kritériá, napr. v stĺpci `ATC kód` *Textové filtre – Začína na*.
2. Kritériá zapíšte do dokumentácie práce (napr. „stomatológia: ATC `A01`,
   `N01B`, `J01`; len lieky na predpis").
3. Naimportujte celý zoznam a potrebné číselníky (aspoň `atc.xls`) –
   55 000 riadkov nie je pre databázu veľa.
4. Výber riešte v aplikácii dotazom, napr. `WHERE atc_kod LIKE 'A01%' OR
   atc_kod LIKE 'N01B%'` – pri zmene rozsahu netreba import opakovať.

**Filter podľa indikačnej skupiny** potrebuje dva súbory:
`zoznam_liekov.xlsx` (stĺpec `Indikačná skupina` pri každom lieku)
a `indikacne_skupiny.xls` (zoznam skupín – `Kod IS`, `Názov IS`). Kód je
text s úvodnou nulou (`07`), pri importe ho neukladajte ako číslo. Liek má
len jednu indikačnú skupinu podľa hlavného použitia, preto stomatologické
skupiny `95` STOMATOLOGICA (7 balení) a `82` STOMATOLOGICA I (0) obsahujú
len gély a ústne vody – lokálne anestetiká sú v skupine `01`. Pre
stomatológiu skupiny kombinujte, napr. `95` + `01` (lokálne anestetiká)
+ `15` (antibiotiká) + `07` (analgetiká) = 2 122 balení:

```sql
WHERE indikacna_skupina IN ('95', '01', '15', '07')
```

Indikačné skupiny (84, jedna úroveň) stačia na hrubý výber, ATC (5 úrovní)
je presnejšie – napr. namiesto všetkých antibiotík len penicilíny `J01C`.

Príklad podľa ATC: skupiny `A01` a `N01B` vyberú spolu 163 balení, z toho 131 je
viazaných na lekársky predpis a 5 uhrádza poisťovňa. Preskripčné
obmedzenie (`PO`) v kategorizácii sa na tento výber nehodí: uvádza len
lieky, ktoré smie na úhradu predpísať iba špecialista.
