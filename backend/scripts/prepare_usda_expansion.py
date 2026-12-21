import csv
import json
import os
from pathlib import Path
from collections import Counter, defaultdict

base = Path(os.environ["TEMP"]) / "florenza-usda-expansion"
source = base / "extraido"

matches = json.loads(
    (base / "taxonomy-matches.json").read_text(encoding="utf-8")
)

def rows(name):
    with (source / name).open(
        encoding="utf-8-sig", newline=""
    ) as file:
        yield from csv.DictReader(file, delimiter="\t")

def dump(value):
    return json.dumps(value, ensure_ascii=False)

print("Carregando ocorrencias...")

occurrences = {
    row["occurrenceID"]: row["taxonID"]
    for row in rows("occurrence_specific.tab")
    if row["taxonID"] in matches
}

profiles = {}
seen = defaultdict(set)
stats = Counter()
toxicity = defaultdict(set)

excluded = {
    "http://eol.org/schema/terms/Present",
    "http://eol.org/schema/terms/NativeRange",
    "http://eol.org/schema/terms/IntroducedRange"
}

print("Consolidando atributos USDA...")

for row in rows("measurement_or_fact_specific.tab"):
    symbol = occurrences.get(row["occurrenceID"])

    if not symbol:
        continue

    if row["measurementOfTaxon"].lower() != "true":
        stats["not_taxon"] += 1
        continue

    match = matches[symbol]
    identifier = match["taxonId"]
    kind = row["measurementType"].strip()
    value = row["measurementValue"].strip()
    unit = row["measurementUnit"].strip()

    if not kind or not value:
        stats["empty"] += 1
        continue

    if kind in excluded:
        stats["distribution_excluded"] += 1
        continue

    profile = profiles.setdefault(identifier, {
        "id": "dwca-" + identifier,
        "taxonId": identifier,
        "scientificName": match["scientificName"],
        "sourceSymbols": [],
        "sourceNames": [],
        "sourceUrls": [],
        "attributes": []
    })

    for key, item in (
        ("sourceSymbols", symbol),
        ("sourceNames", match["sourceName"]),
        ("sourceUrls", match["sourceUrl"])
    ):
        if item not in profile[key]:
            profile[key].append(item)

    signature = (kind, value, unit, symbol)

    if signature in seen[identifier]:
        stats["duplicates"] += 1
        continue

    seen[identifier].add(signature)

    profile["attributes"].append({
        "measurementId": row["measurementID"],
        "type": kind,
        "value": value,
        "unit": unit or None,
        "symbol": symbol,
        "source": row["source"],
        "citation": row["bibliographicCitation"]
    })

    stats["attributes"] += 1

    if kind.endswith("/HumanLivestockToxicity"):
        toxicity[identifier].add(value)

output = base / "usda-prepared-profiles.json"

with output.open("w", encoding="utf-8") as file:
    json.dump({
        "source": "USDA NRCS PLANTS Database",
        "distributor": "Encyclopedia of Life",
        "datasetDoi": "10.5281/zenodo.20646743",
        "datasetVersion": "8",
        "licenseStatus": "pending_verification",
        "profiles": list(profiles.values())
    }, file, ensure_ascii=False, separators=(",", ":"))

print("\n=== IMPORT PACKAGE ===")
print("Profiles:", len(profiles))
print("Attributes:", stats["attributes"])
print("Duplicates excluded:", stats["duplicates"])
print("Distribution excluded:", stats["distribution_excluded"])
print("Non-taxon excluded:", stats["not_taxon"])
print("Empty excluded:", stats["empty"])
print("Species with toxicity:", len(toxicity))
print("Conflicting toxicity codes:", sum(
    len(values) > 1 for values in toxicity.values()
))
print("Size MB:", round(output.stat().st_size / 1048576, 2))

print("\n=== TOXICITY DISTRIBUTION ===")

codes = Counter(
    code
    for values in toxicity.values()
    for code in values
)

for code, count in codes.most_common():
    print(code, count)

print("\n=== TARGET SPECIES ===")

targets = {
    "Lavandula stoechas",
    "Lavandula angustifolia",
    "Monstera deliciosa",
    "Zamioculcas zamiifolia",
    "Helianthus annuus",
    "Ocimum basilicum",
    "Eugenia uniflora",
    "Nerium oleander"
}

for identifier, profile in profiles.items():
    if profile["scientificName"] not in targets:
        continue

    print("\n" + profile["scientificName"])
    print("Taxon:", identifier)
    print("Attributes:", len(profile["attributes"]))
    print("Symbols:", profile["sourceSymbols"])

    for attribute in profile["attributes"]:
        print(
            attribute["type"],
            "|", attribute["value"],
            "|", attribute["unit"] or ""
        )

print("\nPackage:", output)

