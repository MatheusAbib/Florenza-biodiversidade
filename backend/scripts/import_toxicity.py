import json
import os
import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import text
from app.database.connection import get_engine

base = Path(os.environ["LOCALAPPDATA"]) / "Florenza" / "data-sources" / "toxicity"

sabz_path = base / "sabz.json"
tppt_path = base / "tppt" / "tppt-db.db"

for path in (sabz_path, tppt_path):
    if not path.is_file():
        raise FileNotFoundError(path)

sabz = json.loads(sabz_path.read_text(encoding="utf-8-sig"))

sqlite = sqlite3.connect(tppt_path)
sqlite.row_factory = sqlite3.Row

engine = get_engine()

definitions = [
    """
    CREATE TABLE IF NOT EXISTS botanical_toxicity (
        id INT AUTO_INCREMENT PRIMARY KEY,
        source_id VARCHAR(32) CHARACTER SET ascii NOT NULL,
        external_id VARCHAR(100) NOT NULL,
        taxon_id VARCHAR(32) CHARACTER SET ascii,
        scientific_name TEXT NOT NULL,
        common_name TEXT,
        human_toxicity TEXT,
        animal_toxicity TEXT,
        cat_toxicity VARCHAR(30),
        dog_toxicity VARCHAR(30),
        severity VARCHAR(60),
        evidence VARCHAR(60),
        toxic_parts TEXT,
        source_url TEXT,
        raw_data LONGTEXT,
        UNIQUE KEY uq_toxicity_source (source_id, external_id),
        INDEX idx_toxicity_taxon (taxon_id),
        INDEX idx_toxicity_name (scientific_name(191)),
        FOREIGN KEY (taxon_id) REFERENCES botanical_taxa(id),
        FOREIGN KEY (source_id) REFERENCES botanical_sources(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """,
    """
    CREATE TABLE IF NOT EXISTS botanical_phytotoxins (
        id VARCHAR(100) PRIMARY KEY,
        name TEXT,
        substance_class TEXT,
        raw_data LONGTEXT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """,
    """
    CREATE TABLE IF NOT EXISTS botanical_phytotoxin_links (
        id INT AUTO_INCREMENT PRIMARY KEY,
        external_id VARCHAR(100) NOT NULL UNIQUE,
        plant_external_id VARCHAR(100),
        phytotoxin_id VARCHAR(100),
        scientific_name TEXT,
        composition TEXT,
        raw_data LONGTEXT,
        INDEX idx_link_plant (plant_external_id),
        INDEX idx_link_phytotoxin (phytotoxin_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """,
    """
    CREATE TABLE IF NOT EXISTS botanical_references (
        id INT AUTO_INCREMENT PRIMARY KEY,
        source_id VARCHAR(32) CHARACTER SET ascii NOT NULL,
        external_id VARCHAR(100) NOT NULL,
        reference_text LONGTEXT,
        UNIQUE KEY uq_reference_source (source_id, external_id),
        FOREIGN KEY (source_id) REFERENCES botanical_sources(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """
]

with engine.begin() as connection:
    for definition in definitions:
        connection.execute(text(definition))

def upsert(connection, table, record):
    columns = ", ".join(record)
    values = ", ".join(f":{key}" for key in record)
    updates = ", ".join(
        f"{key} = VALUES({key})" for key in record
    )

    connection.execute(text(
        f"INSERT INTO {table} ({columns}) "
        f"VALUES ({values}) "
        f"ON DUPLICATE KEY UPDATE {updates}"
    ), record)

def raw(record):
    return json.dumps(dict(record), ensure_ascii=False)

def clean(value):
    if value is None:
        return None
    return str(value).strip() or None

def resolve_taxon(connection, name):
    if not name:
        return None

    rows = connection.execute(text("""
        SELECT DISTINCT
            CASE
                WHEN taxon_status = 'Accepted' THEN id
                ELSE accepted_id
            END AS resolved_id
        FROM botanical_taxa
        WHERE scientific_name = :name
          AND BINARY scientific_name = BINARY :name
          AND taxon_status IN ('Accepted', 'Synonym')
          AND taxon_rank = 'Species'
    """), {"name": name})

    ids = {row[0] for row in rows if row[0]}

    if len(ids) != 1:
        return None

    return connection.execute(text("""
        SELECT id FROM botanical_taxa
        WHERE id = :id
          AND taxon_status = 'Accepted'
          AND taxon_rank = 'Species'
    """), {"id": next(iter(ids))}).scalar()

def save_toxicity(connection, record):
    record["taxon_id"] = resolve_taxon(
        connection,
        record["scientific_name"]
    )

    upsert(connection, "botanical_toxicity", record)

    return record["taxon_id"] is not None

def sqlite_rows(table):
    return sqlite.execute(f'SELECT * FROM "{table}"')

with engine.begin() as connection:
    metadata = sabz.get("meta", {})

    upsert(connection, "botanical_sources", {
        "id": "sabz",
        "name": "Sabz Plant Toxicity Dataset",
        "version": "1",
        "website": "https://sabz.life/data/",
        "description": raw(metadata)
    })

    upsert(connection, "botanical_sources", {
        "id": "tppt",
        "name": "Toxic Plants and Phytotoxins",
        "version": None,
        "website": "https://www.agroscope.admin.ch/",
        "description": "Agroscope scientific dataset"
    })

    print("Importando Sabz...", flush=True)

    sabz_total = 0
    sabz_matched = 0

    for row in sabz["species"]:
        matched = save_toxicity(connection, {
            "source_id": "sabz",
            "external_id": str(row["id"]),
            "scientific_name": row["scientificName"].strip(),
            "common_name": clean(row.get("commonName")),
            "human_toxicity": None,
            "animal_toxicity": None,
            "cat_toxicity": clean(row.get("toxicityCats")),
            "dog_toxicity": clean(row.get("toxicityDogs")),
            "severity": clean(row.get("toxicitySeverity")),
            "evidence": clean(row.get("toxicitySource")),
            "toxic_parts": None,
            "source_url": clean(row.get("aspcaUrl")),
            "raw_data": raw(row)
        })

        sabz_total += 1
        sabz_matched += int(matched)

    print("Importando plantas TPPT...", flush=True)

    tppt_total = 0
    tppt_matched = 0

    for row in sqlite_rows("Toxic_plant_species"):
        matched = save_toxicity(connection, {
            "source_id": "tppt",
            "external_id": str(row["Plant_number"]),
            "scientific_name": clean(row["Latin_plant_name"]) or "",
            "common_name": clean(row["English_plant_name"]),
            "human_toxicity": clean(row["Human_toxicity"]),
            "animal_toxicity": clean(row["Animal_toxicity"]),
            "cat_toxicity": None,
            "dog_toxicity": None,
            "severity": None,
            "evidence": None,
            "toxic_parts": clean(row["Toxic_plant_part"]),
            "source_url": None,
            "raw_data": raw(row)
        })

        tppt_total += 1
        tppt_matched += int(matched)

    print("Importando fitotoxinas...", flush=True)

    for row in sqlite_rows("Phytotoxins"):
        upsert(connection, "botanical_phytotoxins", {
            "id": str(row["Phytotoxin_number"]),
            "name": clean(row["Phytotoxin_name"]),
            "substance_class": clean(row["PSM_class"]),
            "raw_data": raw(row)
        })

    print("Importando relacionamentos...", flush=True)

    for row in sqlite_rows(
        "Phytotoxin_toxic_plant_species_relationships"
    ):
        upsert(connection, "botanical_phytotoxin_links", {
            "external_id": str(row["Number"]),
            "plant_external_id": clean(row["Plant_number"]),
            "phytotoxin_id": clean(row["Phytotoxin_number"]),
            "scientific_name": clean(row["Latin_plant_name"]),
            "composition": clean(row["Composition"]),
            "raw_data": raw(row)
        })

    print("Importando referencias...", flush=True)

    for row in sqlite_rows("Bibliography"):
        upsert(connection, "botanical_references", {
            "source_id": "tppt",
            "external_id": str(row["Abbreviation"]),
            "reference_text": clean(row["Literature_reference"])
        })

sqlite.close()

print("\n========== IMPORTACAO CONCLUIDA ==========")
print("Sabz:", sabz_total)
print("Sabz vinculados ao WCVP:", sabz_matched)
print("TPPT:", tppt_total)
print("TPPT vinculados ao WCVP:", tppt_matched)

with engine.connect() as connection:
    for table in (
        "botanical_toxicity",
        "botanical_phytotoxins",
        "botanical_phytotoxin_links",
        "botanical_references"
    ):
        count = connection.execute(text(
            f"SELECT COUNT(*) FROM {table}"
        )).scalar()

        print(f"{table}: {count}")

    print("\n========== TESTE BABOSA ==========")

    rows = connection.execute(text("""
        SELECT scientific_name, source_id, taxon_id,
               cat_toxicity, dog_toxicity,
               human_toxicity, toxic_parts
        FROM botanical_toxicity
        WHERE scientific_name = 'Aloe vera'
           OR taxon_id IN (
               SELECT id FROM botanical_taxa
               WHERE scientific_name = 'Aloe vera'
                 AND taxon_status = 'Accepted'
           )
    """))

    for row in rows:
        print(*row, sep=" | ")

    print("\n========== VINCULOS PENDENTES ==========")

    rows = connection.execute(text("""
        SELECT source_id, COUNT(*)
        FROM botanical_toxicity
        WHERE taxon_id IS NULL
        GROUP BY source_id
    """))

    for row in rows:
        print(*row, sep=" | ")