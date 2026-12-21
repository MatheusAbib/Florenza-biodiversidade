import csv
import json
import os
import unicodedata
from pathlib import Path
from collections import Counter, defaultdict

from getpass import getpass
from getpass import getpass
import pymysql
from dotenv import dotenv_values

backend = Path(__file__).resolve().parents[1]
config = dotenv_values(backend / ".env")
base = Path(os.environ["TEMP"]) / "florenza-usda-expansion"
source = base / "extraido" / "taxon.tab"

def normalize(value):
    return " ".join(
        unicodedata.normalize("NFKC", value or "").split()
    ).casefold()

connection = pymysql.connect(
    host=config["DB_HOST"],
    port=int(config.get("DB_PORT", 3306)),
    user=config["DB_USER"],
    password=config.get("DB_PASSWORD") or getpass("Senha do MySQL: "),
    database=config["DB_NAME"],
    charset="utf8mb4",
    cursorclass=pymysql.cursors.SSCursor
)

index = defaultdict(set)

print("Carregando taxonomia WCVP...")

try:
    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT
                t.scientific_name,
                a.id,
                a.scientific_name,
                a.family,
                t.taxon_status
            FROM botanical_taxa t
            JOIN botanical_taxa a
                ON a.id = CASE
                    WHEN t.taxon_status = 'Accepted'
                    THEN t.id
                    ELSE t.accepted_id
                END
            WHERE t.taxon_rank = 'Species'
              AND t.taxon_status IN ('Accepted', 'Synonym')
              AND a.taxon_rank = 'Species'
              AND a.taxon_status = 'Accepted'
        """)

        for name, identifier, accepted, family, status in cursor:
            index[normalize(name)].add((
                str(identifier),
                accepted,
                normalize(family),
                status
            ))
finally:
    connection.close()

print("Nomes taxonomicos indexados:", len(index))

stats = Counter()
matches = {}
unmatched = []
ambiguous = []

with source.open(encoding="utf-8-sig", newline="") as file:
    for row in csv.DictReader(file, delimiter="\t"):
        if normalize(row["taxonRank"]) != "species":
            continue

        stats["species"] += 1

        original = row["scientificName"]
        parts = original.split()

        if len(parts) < 2 or parts[1] in ("x", "X", "×"):
            stats["requires_review"] += 1
            continue

        name = " ".join(parts[:2])
        family = normalize(row["family"])
        candidates = index.get(normalize(name), set())

        if not candidates:
            stats["not_found"] += 1
            unmatched.append(original)
            continue

        compatible = [
            item for item in candidates
            if family and item[2] == family
        ]

        if not compatible:
            stats["family_mismatch"] += 1
            unmatched.append(original)
            continue

        identifiers = {item[0] for item in compatible}

        if len(identifiers) != 1:
            stats["ambiguous"] += 1
            ambiguous.append(original)
            continue

        match = sorted(
            compatible,
            key=lambda item: (
                item[3] != "Accepted",
                item[0]
            )
        )[0]

        identifier, accepted, _, status = match

        matches[row["taxonID"]] = {
            "taxonId": identifier,
            "scientificName": accepted,
            "sourceName": original,
            "sourceFamily": row["family"],
            "matchType": status.lower(),
            "sourceUrl": row["source"]
        }

        stats["matched"] += 1
        stats[status.lower()] += 1

output = base / "taxonomy-matches.json"

with output.open("w", encoding="utf-8") as file:
    json.dump(matches, file, ensure_ascii=False)

print("\n=== RESULTADO DO CRUZAMENTO ===")

for key, value in stats.items():
    print(f"{key}: {value}")

print("Unique accepted taxa:", len({
    item["taxonId"] for item in matches.values()
}))

print("Coverage:", round(
    stats["matched"] / max(stats["species"], 1) * 100, 2
), "%")

print("\n=== SPECIES DE TESTE ===")

targets = [
    "Lavandula stoechas",
    "Lavandula angustifolia",
    "Monstera deliciosa",
    "Zamioculcas zamiifolia",
    "Helianthus annuus",
    "Ocimum basilicum",
    "Eugenia uniflora",
    "Nerium oleander"
]

for target in targets:
    print("\n", target)

    found = [
        (symbol, item)
        for symbol, item in matches.items()
        if normalize(item["scientificName"]) == normalize(target)
        or normalize(item["sourceName"]).startswith(
            normalize(target) + " "
        )
    ]

    if not found:
        print("No match")
    else:
        for symbol, item in found:
            print(symbol, json.dumps(item, ensure_ascii=False))

print("\n=== UNMATCHED SAMPLE ===")
for name in unmatched[:30]:
    print(name)

print("\n=== AMBIGUOUS SAMPLE ===")
for name in ambiguous[:30]:
    print(name)

print("\nOutput:", output)

