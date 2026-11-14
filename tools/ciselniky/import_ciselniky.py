#!/usr/bin/env python3
"""Generate SQL imports for MKCH-10 and selected ŠÚKL medicines."""

import argparse
import csv
import re
import sys
from collections import Counter
from datetime import date, datetime
from pathlib import Path

import openpyxl
import xlrd


# Výber liekov pre endokrinologickú ambulanciu.
ATC_PREFIXES = ("H01", "H02", "H03", "H05", "A10", "M05", "A11CC")

ICD10_PATTERN = re.compile(r"^([A-Z][0-9]{2}(?:\.[0-9]{1,2})?)([†*!]?)$")
BATCH_SIZE = 500
DATA_COLUMNS = (
    "ciselnik",
    "verzia",
    "platne_od",
    "stiahnute",
    "zdroj",
    "subory",
    "sha256",
)


class ImportFailure(Exception):
    """An input or validation error that should terminate generation."""


def repository_root() -> Path:
    return Path(__file__).resolve().parents[2]


def fail(message: str) -> None:
    raise ImportFailure(message)


def warning(message: str) -> None:
    print(f"VAROVANIE: {message}", file=sys.stderr)


def read_versions(path: Path) -> list[dict[str, str]]:
    try:
        with path.open(encoding="utf-8", newline="") as file:
            reader = csv.DictReader(file)
            if reader.fieldnames is None or any(
                column not in reader.fieldnames for column in DATA_COLUMNS
            ):
                fail(f"Súbor {path} nemá očakávané stĺpce: {', '.join(DATA_COLUMNS)}")
            return list(reader)
    except OSError as exc:
        fail(f"Nepodarilo sa načítať {path}: {exc}")


def select_version(
    rows: list[dict[str, str]], code_list: str, requested_version: str | None
) -> dict[str, str]:
    candidates = [row for row in rows if row["ciselnik"] == code_list]
    if requested_version is not None:
        matches = [row for row in candidates if row["verzia"] == requested_version]
        if len(matches) != 1:
            fail(
                f"Verzia {requested_version!r} pre číselník {code_list!r} "
                f"nebola nájdená jednoznačne."
            )
        return matches[0]

    today = date.today()
    valid_rows = []
    for row in candidates:
        effective_date = row["platne_od"].strip()
        if not effective_date:
            valid_rows.append(row)
            continue
        try:
            if date.fromisoformat(effective_date) <= today:
                valid_rows.append(row)
        except ValueError:
            fail(
                f"Neplatný dátum platne_od {effective_date!r} "
                f"pre číselník {code_list!r}."
            )
    if not valid_rows:
        fail(f"Pre číselník {code_list!r} nie je dostupná platná verzia.")
    return max(valid_rows, key=lambda row: row["verzia"])


def version_directory(data_dir: Path, row: dict[str, str]) -> Path:
    return data_dir / "archiv" / row["ciselnik"] / row["verzia"]


def read_icd10(path: Path) -> tuple[list[tuple[str, str, str | None]], int]:
    matches = sorted(path.glob("Medzinarodna_klasifikacia_chorob_*.xls"))
    if len(matches) != 1:
        fail(
            f"V {path} sa očakával práve jeden súbor "
            "Medzinarodna_klasifikacia_chorob_*.xls."
        )

    records: list[tuple[str, str, str | None]] = []
    seen_codes: set[str] = set()
    skipped = 0
    try:
        workbook = xlrd.open_workbook(matches[0])
    except (OSError, xlrd.XLRDError) as exc:
        fail(f"Nepodarilo sa načítať MKCH súbor {matches[0]}: {exc}")

    for sheet in workbook.sheets()[1:]:
        for row_index in range(1, sheet.nrows):
            values = sheet.row_values(row_index)
            raw_code = values[0] if values else ""
            code_text = str(raw_code).strip() if raw_code is not None else ""
            if not code_text or "-" in code_text:
                continue

            match = ICD10_PATTERN.fullmatch(code_text)
            if match is None:
                warning(
                    f"MKCH hárok {sheet.name!r}, riadok {row_index + 1}: "
                    f"neplatný kód {raw_code!r}; riadok sa preskakuje."
                )
                skipped += 1
                continue

            code, mark = match.groups()
            display = " ".join(str(values[1] if len(values) > 1 else "").split())
            if not display:
                fail(
                    f"MKCH hárok {sheet.name!r}, riadok {row_index + 1}: "
                    f"kód {code!r} nemá názov."
                )
            if code in seen_codes:
                fail(f"Duplicitný MKCH kód {code!r}.")
            check_length("icd10 code", code, 10)
            check_length("icd10 display_sk", display, 255)
            seen_codes.add(code)
            records.append((code, display, mark or None))

    return sorted(records, key=lambda record: record[0]), skipped


def normalized_value(value: object) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def parse_registration_date(value: object) -> date | None:
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    if isinstance(value, str):
        return datetime.strptime(value.strip(), "%d.%m.%Y").date()
    raise ValueError(f"nepodporovaný typ {type(value).__name__}")


def read_drugs(
    path: Path, list_version: str
) -> tuple[list[tuple[str, str, str | None, str | None, str | None, str | None]], int]:
    if not path.is_file():
        fail(f"Súbor so zoznamom liekov neexistuje: {path}")
    try:
        list_date = date.fromisoformat(list_version)
    except ValueError:
        fail(f"Verzia zoznamu liekov {list_version!r} nie je dátum ISO.")

    try:
        workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
    except (OSError, openpyxl.utils.exceptions.InvalidFileException) as exc:
        fail(f"Nepodarilo sa načítať zoznam liekov {path}: {exc}")

    records: list[
        tuple[str, str, str | None, str | None, str | None, str | None]
    ] = []
    seen_codes: set[str] = set()
    skipped = 0
    try:
        sheet = workbook.worksheets[0]
        headers = [normalized_value(value) for value in next(sheet.iter_rows(
            min_row=1, max_row=1, values_only=True
        ))]
        required_headers = (
            "ŠÚKL kód",
            "Názov",
            "Doplnok",
            "lie_sila",
            "ATC kód",
            "atc_nazov_sk",
        )
        indexes: dict[str, int] = {}
        for header in required_headers:
            if headers.count(header) != 1:
                fail(f"V zozname liekov chýba alebo sa opakuje stĺpec {header!r}.")
            indexes[header] = headers.index(header)
        expiry_headers = [
            index
            for index, value in enumerate(headers)
            if value is not None and value.startswith("Platnosť do")
        ]
        if len(expiry_headers) != 1:
            fail("V zozname liekov sa očakáva práve jeden stĺpec začínajúci 'Platnosť do'.")
        indexes["Platnosť do"] = expiry_headers[0]

        for row_number, values in enumerate(
            sheet.iter_rows(min_row=2, values_only=True), start=2
        ):
            atc_value = values[indexes["ATC kód"]] if indexes["ATC kód"] < len(values) else None
            atc_code = normalized_value(atc_value)
            if atc_code is None or not atc_code.startswith(ATC_PREFIXES):
                continue

            registration = (
                values[indexes["Platnosť do"]]
                if indexes["Platnosť do"] < len(values)
                else None
            )
            if registration in ("D", "P"):
                pass
            else:
                try:
                    if parse_registration_date(registration) < list_date:
                        continue
                except (TypeError, ValueError):
                    warning(
                        f"Liek riadok {row_number}: neplatná hodnota Platnosť do "
                        f"{registration!r}; riadok sa preskakuje."
                    )
                    skipped += 1
                    continue

            def value_for(header: str) -> str | None:
                index = indexes[header]
                return normalized_value(values[index] if index < len(values) else None)

            sukl_code = value_for("ŠÚKL kód")
            name = value_for("Názov")
            if not sukl_code:
                fail(f"Liek riadok {row_number} nemá ŠÚKL kód.")
            if not name:
                fail(f"Liek riadok {row_number} ({sukl_code}) nemá názov.")
            name = " ".join(name.split())
            supplement = value_for("Doplnok")
            atc_code = None if atc_code == "?" else atc_code
            active_substance = value_for("atc_nazov_sk")
            strength = value_for("lie_sila")

            if sukl_code in seen_codes:
                fail(f"Duplicitný ŠÚKL kód {sukl_code!r}.")
            for column, value, limit in (
                ("sukl_code", sukl_code, 10),
                ("name", name, 255),
                ("supplement", supplement, 255),
                ("atc_code", atc_code, 7),
                ("active_substance", active_substance, 255),
                ("strength", strength, 100),
            ):
                if value is not None:
                    check_length(f"drug.{column}", value, limit)

            seen_codes.add(sukl_code)
            records.append(
                (sukl_code, name, supplement, atc_code, active_substance, strength)
            )
    finally:
        workbook.close()

    return sorted(records, key=lambda record: record[0]), skipped


def check_length(column: str, value: str, limit: int) -> None:
    if len(value) > limit:
        fail(f"Hodnota {column} má dĺžku {len(value)}, maximum je {limit}: {value!r}.")


def sql_value(value: str | bool | None) -> str:
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    return "'" + value.replace("'", "''") + "'"


def batched(iterable: list[tuple], size: int):
    for start in range(0, len(iterable), size):
        yield iterable[start : start + size]


def insert_statements(
    table: str,
    columns: tuple[str, ...],
    records: list[tuple],
    conflict_key: str,
    updates: tuple[str, ...],
) -> list[str]:
    statements = []
    for batch in batched(records, BATCH_SIZE):
        values = ",\n".join(
            "    (" + ", ".join(sql_value(value) for value in record) + ")"
            for record in batch
        )
        update_clause = ",\n    ".join(
            f"{column} = EXCLUDED.{column}" for column in updates
        )
        statements.append(
            f"INSERT INTO {table} ({', '.join(columns)}) VALUES\n"
            f"{values}\n"
            f"ON CONFLICT ({conflict_key}) DO UPDATE SET\n"
            f"    {update_clause};"
        )
    return statements


def generate_sql(
    icd_records: list[tuple[str, str, str | None]],
    drug_records: list[tuple[str, str, str | None, str | None, str | None, str | None]],
    icd_version: dict[str, str],
    drug_version: dict[str, str],
) -> str:
    marks = Counter(mark for _, _, mark in icd_records)
    lines = [
        "-- Vygenerované skriptom tools/ciselniky/import_ciselniky.py; needitovať ručne.",
        f"-- MKCH-10 {icd_version['verzia']}: {len(icd_records)} riadkov "
        f"(† {marks['†']}, * {marks['*']}, ! {marks['!']}, bez značky {marks[None]}).",
        f"-- ŠÚKL lieky {drug_version['verzia']}: {len(drug_records)} riadkov.",
        "",
        "BEGIN;",
        "",
        "UPDATE icd10 SET is_active = FALSE;",
        *insert_statements(
            "icd10",
            ("code", "display_sk", "dual_coding_mark", "is_active"),
            [(*record, True) for record in icd_records],
            "code",
            ("display_sk", "dual_coding_mark", "is_active"),
        ),
        "",
        "UPDATE drug SET is_active = FALSE;",
        *insert_statements(
            "drug",
            (
                "sukl_code",
                "name",
                "supplement",
                "atc_code",
                "active_substance",
                "strength",
                "is_active",
            ),
            [(*record, True) for record in drug_records],
            "sukl_code",
            (
                "name",
                "supplement",
                "atc_code",
                "active_substance",
                "strength",
                "is_active",
            ),
        ),
        "",
        "INSERT INTO code_list_version (code_list, version, sha256) VALUES",
        f"    ({sql_value('mkch10')}, {sql_value(icd_version['verzia'])}, "
        f"{sql_value(icd_version['sha256'])}),",
        f"    ({sql_value('sukl_zoznam_liekov')}, "
        f"{sql_value(drug_version['verzia'])}, "
        f"{sql_value(drug_version['sha256'])})",
        "ON CONFLICT (code_list) DO UPDATE SET",
        "    version = EXCLUDED.version,",
        "    sha256 = EXCLUDED.sha256,",
        "    imported_at = now();",
        "",
        "COMMIT;",
        "",
    ]
    return "\n".join(lines)


def main() -> int:
    root = repository_root()
    data_dir = root / "ciselniky" / "data"
    default_output = root / "backend" / "backend" / "Schema" / "endocare_ciselniky.sql"

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mkch10-verzia")
    parser.add_argument("--lieky-verzia")
    parser.add_argument("--output", type=Path, default=default_output)
    args = parser.parse_args()

    versions = read_versions(data_dir / "verzie.csv")
    icd_version = select_version(versions, "mkch10", args.mkch10_verzia)
    drug_version = select_version(
        versions, "sukl_zoznam_liekov", args.lieky_verzia
    )
    icd_records, icd_skipped = read_icd10(
        version_directory(data_dir, icd_version)
    )
    drug_records, drug_skipped = read_drugs(
        version_directory(data_dir, drug_version) / "zoznam_liekov.xlsx",
        drug_version["verzia"],
    )

    output = args.output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        generate_sql(icd_records, drug_records, icd_version, drug_version),
        encoding="utf-8",
        newline="\n",
    )

    marks = Counter(mark for _, _, mark in icd_records)
    print(f"MKCH-10 verzia: {icd_version['verzia']}")
    print(f"Lieky ŠÚKL verzia: {drug_version['verzia']}")
    print(
        f"icd10: {len(icd_records)} "
        f"(† {marks['†']}, * {marks['*']}, ! {marks['!']}, "
        f"bez značky {marks[None]})"
    )
    print(f"Lieky: {len(drug_records)}")
    print(f"Preskočené riadky: {icd_skipped + drug_skipped}")
    print(f"SQL: {output}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except ImportFailure as exc:
        print(f"CHYBA: {exc}", file=sys.stderr)
        raise SystemExit(1)
