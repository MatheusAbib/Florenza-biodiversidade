import csv
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import text
from app.database.connection import get_engine

source = (
    Path(os.environ["LOCALAPPDATA"])
    / "Florenza"
    / "data-sources"
    / "wcvp"
    / "extracted" / "wcvp_names.csv"
)

if not source.is_file():
    raise FileNotFoundError(source)

engine = get_engine()

with engine.begin() as connection:
    connection.execute(text("""
        CREATE TABLE IF NOT EXISTS botanical_sources (
            id VARCHAR(32) CHARACTER SET ascii PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            version VARCHAR(50),
            website TEXT,
            description TEXT
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """))

    connection.execute(text("""
        CREATE TABLE IF NOT EXISTS botanical_taxa (
            id VARCHAR(32) CHARACTER SET ascii PRIMARY KEY,
            source_id VARCHAR(32) CHARACTER SET ascii NOT NULL,
            scientific_name TEXT NOT NULL,
            authors TEXT,
            taxon_rank VARCHAR(60),
            taxon_status VARCHAR(60),
            family VARCHAR(180),
            genus VARCHAR(180),
            accepted_id VARCHAR(32) CHARACTER SET ascii,
            parent_id VARCHAR(32) CHARACTER SET ascii,
            ipni_id VARCHAR(100),
            powo_id VARCHAR(100),
            life_form TEXT,
            climate TEXT,
            geographic_area TEXT,
            INDEX idx_scientific_name (scientific_name(191)),
            INDEX idx_family (family),
            INDEX idx_genus (genus),
            INDEX idx_accepted (accepted_id),
            INDEX idx_parent (parent_id),
            INDEX idx_status (taxon_status),
            CONSTRAINT fk_taxa_source
                FOREIGN KEY (source_id)
                REFERENCES botanical_sources(id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """))

    connection.execute(text("""
        INSERT INTO botanical_sources
            (id, name, version, website, description)
        VALUES
            ('wcvp',
             'World Checklist of Vascular Plants',
             '16',
             'https://powo.science.kew.org/',
             'Taxonomic data from Royal Botanic Gardens, Kew')
        ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            version = VALUES(version),
            website = VALUES(website),
            description = VALUES(description)
    """))

statement = text("""
    INSERT INTO botanical_taxa (
        id, source_id, scientific_name, authors,
        taxon_rank, taxon_status, family, genus,
        accepted_id, parent_id, ipni_id, powo_id,
        life_form, climate, geographic_area
    ) VALUES (
        :id, :source_id, :scientific_name, :authors,
        :taxon_rank, :taxon_status, :family, :genus,
        :accepted_id, :parent_id, :ipni_id, :powo_id,
        :life_form, :climate, :geographic_area
    )
    ON DUPLICATE KEY UPDATE
        scientific_name = VALUES(scientific_name),
        authors = VALUES(authors),
        taxon_rank = VALUES(taxon_rank),
        taxon_status = VALUES(taxon_status),
        family = VALUES(family),
        genus = VALUES(genus),
        accepted_id = VALUES(accepted_id),
        parent_id = VALUES(parent_id),
        ipni_id = VALUES(ipni_id),
        powo_id = VALUES(powo_id),
        life_form = VALUES(life_form),
        climate = VALUES(climate),
        geographic_area = VALUES(geographic_area)
""")

mapping = {
    "id": "plant_name_id",
    "scientific_name": "taxon_name",
    "authors": "taxon_authors",
    "taxon_rank": "taxon_rank",
    "taxon_status": "taxon_status",
    "family": "family",
    "genus": "genus",
    "accepted_id": "accepted_plant_name_id",
    "parent_id": "parent_plant_name_id",
    "ipni_id": "ipni_id",
    "powo_id": "powo_id",
    "life_form": "lifeform_description",
    "climate": "climate_description",
    "geographic_area": "geographic_area"
}

def save_batch(batch):
    with engine.begin() as connection:
        connection.execute(statement, batch)

csv.field_size_limit(10_000_000)

total = 0
skipped = 0
batch = []

print("Iniciando importacao WCVP...", flush=True)

with source.open("r", encoding="utf-8-sig", newline="") as file:
    reader = csv.DictReader(file, delimiter="|")

    missing = set(mapping.values()) - set(reader.fieldnames or [])

    if missing:
        raise RuntimeError(f"Colunas ausentes: {missing}")

    for row in reader:
        record = {
            target: (row.get(origin) or "").strip() or None
            for target, origin in mapping.items()
        }

        if not record["id"] or not record["scientific_name"]:
            skipped += 1
            continue

        record["source_id"] = "wcvp"
        batch.append(record)

        if len(batch) >= 2000:
            save_batch(batch)
            total += len(batch)
            batch.clear()

            if total % 20000 == 0:
                print(f"Processados: {total:,}", flush=True)

    if batch:
        save_batch(batch)
        total += len(batch)

print("\n========== IMPORTACAO CONCLUIDA ==========")
print("Processados:", total)
print("Ignorados:", skipped)

with engine.connect() as connection:
    count = connection.execute(text("""
        SELECT COUNT(*) FROM botanical_taxa
    """)).scalar()

    print("Registros no banco:", count)

    print("\n========== CLASSIFICACAO ==========")

    rows = connection.execute(text("""
        SELECT taxon_rank, taxon_status, COUNT(*) AS total
        FROM botanical_taxa
        GROUP BY taxon_rank, taxon_status
        ORDER BY total DESC
    """))

    for row in rows:
        print(*row, sep=" | ")

    print("\n========== TESTE GIRASSOL ==========")

    rows = connection.execute(text("""
        SELECT id, scientific_name, family, taxon_status
        FROM botanical_taxa
        WHERE scientific_name = 'Helianthus annuus'
    """))

    for row in rows:
        print(*row, sep=" | ")