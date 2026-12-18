import json
import re
import sys
import unicodedata
from pathlib import Path
from collections import defaultdict

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import text
from app.database.connection import get_engine

root = Path(__file__).resolve().parents[2]
base = root / "public" / "data" / "flora-brasil"

if not base.is_dir():
    raise FileNotFoundError(base)

metadata = json.loads(
    (base / "metadata.json").read_text(encoding="utf-8-sig")
)

engine = get_engine()

definitions = [
    """
    CREATE TABLE IF NOT EXISTS botanical_brazilian_flora (
        id VARCHAR(32) CHARACTER SET ascii PRIMARY KEY,
        source_id VARCHAR(32) CHARACTER SET ascii NOT NULL,
        taxon_id VARCHAR(32) CHARACTER SET ascii,
        scientific_name TEXT NOT NULL,
        accepted_name TEXT,
        authorship TEXT,
        family VARCHAR(180),
        genus VARCHAR(180),
        source_url TEXT,
        raw_data LONGTEXT,
        INDEX idx_br_taxon (taxon_id),
        INDEX idx_br_name (scientific_name(191)),
        INDEX idx_br_family (family),
        INDEX idx_br_genus (genus),
        FOREIGN KEY (taxon_id) REFERENCES botanical_taxa(id),
        FOREIGN KEY (source_id) REFERENCES botanical_sources(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """,
    """
    CREATE TABLE IF NOT EXISTS botanical_brazilian_names (
        id INT AUTO_INCREMENT PRIMARY KEY,
        flora_id VARCHAR(32) CHARACTER SET ascii NOT NULL,
        name_type VARCHAR(20) CHARACTER SET ascii NOT NULL,
        name TEXT NOT NULL,
        INDEX idx_br_names_flora (flora_id),
        INDEX idx_br_names_name (name(191)),
        FOREIGN KEY (flora_id)
            REFERENCES botanical_brazilian_flora(id)
            ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """,
    """
    CREATE TABLE IF NOT EXISTS botanical_brazilian_distribution (
        id INT AUTO_INCREMENT PRIMARY KEY,
        flora_id VARCHAR(32) CHARACTER SET ascii NOT NULL,
        location_type VARCHAR(20) CHARACTER SET ascii NOT NULL,
        location_name VARCHAR(180) NOT NULL,
        INDEX idx_br_dist_flora (flora_id),
        INDEX idx_br_dist_location (location_name),
        FOREIGN KEY (flora_id)
            REFERENCES botanical_brazilian_flora(id)
            ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """,
    """
    CREATE TABLE IF NOT EXISTS botanical_brazilian_traits (
        id INT AUTO_INCREMENT PRIMARY KEY,
        flora_id VARCHAR(32) CHARACTER SET ascii NOT NULL,
        trait_type VARCHAR(30) CHARACTER SET ascii NOT NULL,
        trait_value TEXT NOT NULL,
        INDEX idx_br_trait_flora (flora_id),
        INDEX idx_br_trait_type (trait_type),
        FOREIGN KEY (flora_id)
            REFERENCES botanical_brazilian_flora(id)
            ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """
]

with engine.begin() as connection:
    for definition in definitions:
        connection.execute(text(definition))

    connection.execute(text("""
        INSERT INTO botanical_sources (
            id, name, version, website, description
        ) VALUES (
            'flora-brasil',
            'Flora e Funga do Brasil',
            :version,
            :website,
            :description
        )
        ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            version = VALUES(version),
            website = VALUES(website),
            description = VALUES(description)
    """), {
        "version": metadata.get("generatedAt"),
        "website": metadata.get("sourceUrl"),
        "description": json.dumps(metadata, ensure_ascii=False)
    })

def normalize(value):
    value = unicodedata.normalize("NFKC", value or "")
    value = re.sub(r"\s+", " ", value.strip())
    value = re.sub(r"\s+[xX]\s+", " × ", value)
    value = re.sub(r"\s*×\s*", " × ", value)
    return value.casefold().strip()

def author_key(value):
    return re.sub(r"[\s.]+", "", normalize(value))

records = []

for path in sorted(base.glob("*.json")):
    if path.stem.startswith("index"):
        continue

    if path.name == "metadata.json":
        continue

    data = json.loads(path.read_text(encoding="utf-8-sig"))

    if isinstance(data, list):
        records.extend(
            row for row in data
            if isinstance(row, dict)
            and row.get("id")
            and row.get("scientificName")
        )

print("Registros brasileiros:", len(records), flush=True)

names = {
    normalize(row["scientificName"])
    for row in records
}

lookup = defaultdict(list)

print("Preparando indice taxonomico WCVP...", flush=True)

with engine.connect() as connection:
    result = connection.execution_options(
        stream_results=True
    ).execute(text("""
        SELECT id, scientific_name, authors,
               family, taxon_status, accepted_id
        FROM botanical_taxa
        WHERE taxon_rank = 'Species'
          AND taxon_status IN ('Accepted', 'Synonym')
    """))

    for row in result.mappings():
        key = normalize(row["scientific_name"])

        if key in names:
            lookup[key].append(dict(row))

def resolve(row):
    key = normalize(row["scientificName"])
    family = normalize(row.get("family"))
    authors = author_key(row.get("authorship"))

    matches = [
        item for item in lookup.get(key, [])
        if not family
        or normalize(item["family"]) == family
    ]

    if authors:
        matches = [
            item for item in matches
            if author_key(item["authors"]) == authors
        ]

    ids = {
        item["id"]
        if item["taxon_status"] == "Accepted"
        else item["accepted_id"]
        for item in matches
    }

    ids.discard(None)
    ids.discard("")

    return next(iter(ids)) if len(ids) == 1 else None

with engine.connect() as connection:
    accepted_ids = {
        row[0]
        for row in connection.execute(text("""
            SELECT id
            FROM botanical_taxa
            WHERE taxon_status = 'Accepted'
              AND taxon_rank = 'Species'
        """))
    }

flora_statement = text("""
    INSERT INTO botanical_brazilian_flora (
        id, source_id, taxon_id, scientific_name,
        accepted_name, authorship, family,
        genus, source_url, raw_data
    ) VALUES (
        :id, 'flora-brasil', :taxon_id, :scientific_name,
        :accepted_name, :authorship, :family,
        :genus, :source_url, :raw_data
    )
    ON DUPLICATE KEY UPDATE
        taxon_id = VALUES(taxon_id),
        scientific_name = VALUES(scientific_name),
        accepted_name = VALUES(accepted_name),
        authorship = VALUES(authorship),
        family = VALUES(family),
        genus = VALUES(genus),
        source_url = VALUES(source_url),
        raw_data = VALUES(raw_data)
""")

name_statement = text("""
    INSERT INTO botanical_brazilian_names (
        flora_id, name_type, name
    ) VALUES (
        :flora_id, :name_type, :name
    )
""")

distribution_statement = text("""
    INSERT INTO botanical_brazilian_distribution (
        flora_id, location_type, location_name
    ) VALUES (
        :flora_id, :location_type, :location_name
    )
""")

trait_statement = text("""
    INSERT INTO botanical_brazilian_traits (
        flora_id, trait_type, trait_value
    ) VALUES (
        :flora_id, :trait_type, :trait_value
    )
""")

def values(row, field):
    items = row.get(field) or []

    if not isinstance(items, list):
        items = [items]

    return sorted({
        str(item).strip()
        for item in items
        if item is not None and str(item).strip()
    })

def save_batch(batch):
    flora = []
    names = []
    distributions = []
    traits = []
    linked = 0

    for row in batch:
        flora_id = str(row["id"])
        taxon_id = resolve(row)

        if taxon_id not in accepted_ids:
            taxon_id = None

        linked += int(taxon_id is not None)

        flora.append({
            "id": flora_id,
            "taxon_id": taxon_id,
            "scientific_name": row["scientificName"],
            "accepted_name": row.get("acceptedName"),
            "authorship": row.get("authorship"),
            "family": row.get("family"),
            "genus": row.get("genus"),
            "source_url": row.get("sourceUrl"),
            "raw_data": json.dumps(row, ensure_ascii=False)
        })

        for field, name_type in (
            ("synonyms", "synonym"),
            ("commonNames", "common")
        ):
            for value in values(row, field):
                names.append({
                    "flora_id": flora_id,
                    "name_type": name_type,
                    "name": value
                })

        for field, location_type in (
            ("states", "state"),
            ("domains", "domain")
        ):
            for value in values(row, field):
                distributions.append({
                    "flora_id": flora_id,
                    "location_type": location_type,
                    "location_name": value
                })

        for field, trait_type in (
            ("origin", "origin"),
            ("endemism", "endemism"),
            ("lifeForms", "life_form"),
            ("habitats", "habitat"),
            ("vegetationTypes", "vegetation_type")
        ):
            for value in values(row, field):
                traits.append({
                    "flora_id": flora_id,
                    "trait_type": trait_type,
                    "trait_value": value
                })

    with engine.begin() as connection:
        connection.execute(flora_statement, flora)

        identifiers = [
            {"flora_id": item["id"]}
            for item in flora
        ]

        for table in (
            "botanical_brazilian_names",
            "botanical_brazilian_distribution",
            "botanical_brazilian_traits"
        ):
            connection.execute(text(
                f"DELETE FROM {table} WHERE flora_id = :flora_id"
            ), identifiers)

        if names:
            connection.execute(name_statement, names)

        if distributions:
            connection.execute(
                distribution_statement, distributions
            )

        if traits:
            connection.execute(trait_statement, traits)

    return linked

total = 0
linked = 0

print("Importando Flora e Funga do Brasil...", flush=True)

for start in range(0, len(records), 500):
    batch = records[start:start + 500]

    linked += save_batch(batch)
    total += len(batch)

    if total % 2500 == 0 or total == len(records):
        print(
            f"Processados: {total:,} | Vinculados: {linked:,}",
            flush=True
        )

print("\n========== IMPORTACAO CONCLUIDA ==========")
print("Processados:", total)
print("Vinculados ao WCVP:", linked)
print("Sem vinculo:", total - linked)

with engine.connect() as connection:
    for table in (
        "botanical_brazilian_flora",
        "botanical_brazilian_names",
        "botanical_brazilian_distribution",
        "botanical_brazilian_traits"
    ):
        count = connection.execute(text(
            f"SELECT COUNT(*) FROM {table}"
        )).scalar()

        print(f"{table}: {count}")

    print("\n========== DOMINIOS FITOGEOGRAFICOS ==========")

    for row in connection.execute(text("""
        SELECT location_name, COUNT(*)
        FROM botanical_brazilian_distribution
        WHERE location_type = 'domain'
        GROUP BY location_name
        ORDER BY COUNT(*) DESC
    """)):
        print(*row, sep=" | ")

    print("\n========== FORMAS DE VIDA ==========")

    for row in connection.execute(text("""
        SELECT trait_value, COUNT(*)
        FROM botanical_brazilian_traits
        WHERE trait_type = 'life_form'
        GROUP BY trait_value
        ORDER BY COUNT(*) DESC
    """)):
        print(*row, sep=" | ")

    print("\n========== TESTE DE CODIFICACAO ==========")

    for row in connection.execute(text("""
        SELECT f.scientific_name, t.trait_type, t.trait_value
        FROM botanical_brazilian_flora f
        JOIN botanical_brazilian_traits t
            ON t.flora_id = f.id
        WHERE f.scientific_name = 'Babiana nervosa'
    """)):
        print(*row, sep=" | ")