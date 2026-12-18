import re
import sys
import unicodedata
from pathlib import Path
from collections import defaultdict, Counter

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import text
from app.database.connection import get_engine

engine = get_engine()

def normalize(value):
    value = unicodedata.normalize("NFKC", value or "")
    value = re.sub(r"\s+", " ", value.strip())
    value = re.sub(r"\s+[xX]\s+", " × ", value)
    value = re.sub(r"\s*×\s*", " × ", value)
    return value.casefold().strip()

def author_key(value):
    return re.sub(r"[\s.]+", "", normalize(value))

def candidates(name):
    normalized = normalize(name)
    parts = normalized.split()

    if not parts:
        return []

    if len(parts) == 1:
        return [(normalized, "Genus", "genus")]

    if parts[1] in ("sp.", "spp.", "species"):
        return [(parts[0], "Genus", "genus")]

    if re.search(
        r"\b(aggr|agg|sensu|hybrid)\b|s\.\s*[ls]\.",
        normalized
    ):
        return []

    if re.search(r"\b(subsp|ssp|var|forma|subvar|subf)\.?\s", normalized):
        return [(normalized, None, "exact")]

    length = 3 if parts[1] == "×" else 2

    if len(parts) < length:
        return []

    base = " ".join(parts[:length])

    if not re.fullmatch(
        r"[\w-]+ (?:× )?[\w-]+",
        base
    ):
        return []

    return [
        (normalized, "Species", "exact"),
        (base, "Species", "binomial")
    ]

def accepted_id(connection, row):
    target = (
        row["id"]
        if row["taxon_status"] == "Accepted"
        else row["accepted_id"]
    )

    if not target:
        return None

    result = connection.execute(text("""
        SELECT id, taxon_rank
        FROM botanical_taxa
        WHERE id = :id
          AND taxon_status = 'Accepted'
    """), {"id": target}).mappings().first()

    if not result:
        return None

    if result["taxon_rank"] != row["taxon_rank"]:
        return None

    return result["id"]

def resolve(connection, original):
    for name, rank, method in candidates(original):
        variants = {
            name,
            name.replace(" × ", " x "),
            name.replace(" × ", " ×")
        }

        rows = []

        for variant in variants:
            result = connection.execute(text("""
                SELECT id, scientific_name, authors,
                       taxon_rank, taxon_status, accepted_id
                FROM botanical_taxa
                WHERE scientific_name = :name
                  AND taxon_status IN ('Accepted', 'Synonym')
            """), {"name": variant})

            for row in result.mappings():
                if rank and row["taxon_rank"] != rank:
                    continue

                if normalize(row["scientific_name"]) != name:
                    continue

                rows.append(dict(row))

        if not rows:
            continue

        if method == "binomial":
            original_key = normalize(original)
            supplied_author = original_key[len(name):].strip()

            if supplied_author:
                rows = [
                    row for row in rows
                    if author_key(row["authors"])
                    == author_key(supplied_author)
                ]

                method = "authorship"

        ids = {
            target
            for row in rows
            if (target := accepted_id(connection, row))
        }

        if len(ids) == 1:
            return next(iter(ids)), method

        if len(ids) > 1:
            return None, "ambiguous"

    return None, "unresolved"

with engine.begin() as connection:
    pending = connection.execute(text("""
        SELECT id, source_id, scientific_name
        FROM botanical_toxicity
        WHERE taxon_id IS NULL
        ORDER BY source_id, scientific_name
    """)).mappings().all()

    stats = defaultdict(Counter)
    unresolved = []

    print("Resolvendo vinculos taxonomicos...", flush=True)

    for index, row in enumerate(pending, 1):
        taxon_id, method = resolve(
            connection,
            row["scientific_name"]
        )

        stats[row["source_id"]][method] += 1

        if taxon_id:
            connection.execute(text("""
                UPDATE botanical_toxicity
                SET taxon_id = :taxon_id
                WHERE id = :id
                  AND taxon_id IS NULL
            """), {
                "taxon_id": taxon_id,
                "id": row["id"]
            })
        else:
            unresolved.append((
                row["source_id"],
                row["scientific_name"],
                method
            ))

        if index % 100 == 0:
            print(
                f"Analisados: {index}/{len(pending)}",
                flush=True
            )

print("\n========== METODOS DE RESOLUCAO ==========")

for source, methods in stats.items():
    print(source)

    for method, count in methods.items():
        print(f"  {method}: {count}")

with engine.connect() as connection:
    print("\n========== COBERTURA FINAL ==========")

    for row in connection.execute(text("""
        SELECT source_id,
               COUNT(*) AS total,
               COUNT(taxon_id) AS linked,
               COUNT(*) - COUNT(taxon_id) AS pending,
               ROUND(
                   COUNT(taxon_id) * 100.0 / COUNT(*),
                   2
               ) AS coverage
        FROM botanical_toxicity
        GROUP BY source_id
    """)):
        print(*row, sep=" | ")

    print("\n========== VINCULOS POR NIVEL ==========")

    for row in connection.execute(text("""
        SELECT t.source_id, b.taxon_rank, COUNT(*)
        FROM botanical_toxicity t
        INNER JOIN botanical_taxa b ON b.id = t.taxon_id
        GROUP BY t.source_id, b.taxon_rank
    """)):
        print(*row, sep=" | ")

print("\n========== PENDENCIAS ==========")

for row in unresolved[:50]:
    print(*row, sep=" | ")

print("\nTotal de pendencias:", len(unresolved))