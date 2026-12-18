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
    / "extracted"
    / "wcvp_distribution.csv"
)

if not source.is_file():
    raise FileNotFoundError(source)

mapping = {
    "id": "plant_locality_id",
    "taxon_id": "plant_name_id",
    "continent_code": "continent_code_l1",
    "continent": "continent",
    "region_code": "region_code_l2",
    "region": "region",
    "area_code": "area_code_l3",
    "area": "area",
    "introduced": "introduced",
    "extinct": "extinct",
    "location_doubtful": "location_doubtful"
}

csv.field_size_limit(10_000_000)

with source.open("r", encoding="utf-8-sig", newline="") as file:
    reader = csv.DictReader(file, delimiter="|")
    missing = set(mapping.values()) - set(reader.fieldnames or [])

    if missing:
        raise RuntimeError(f"Colunas ausentes: {missing}")

engine = get_engine()

with engine.begin() as connection:
    connection.execute(text("""
        CREATE TABLE IF NOT EXISTS botanical_distribution (
            id VARCHAR(32) CHARACTER SET ascii PRIMARY KEY,
            taxon_id VARCHAR(32) CHARACTER SET ascii NOT NULL,
            continent_code VARCHAR(20),
            continent VARCHAR(180),
            region_code VARCHAR(20),
            region VARCHAR(180),
            area_code VARCHAR(20),
            area VARCHAR(180),
            introduced VARCHAR(30),
            extinct VARCHAR(30),
            location_doubtful VARCHAR(30),
            INDEX idx_distribution_taxon (taxon_id),
            INDEX idx_distribution_area (area_code),
            INDEX idx_distribution_region (region_code),
            CONSTRAINT fk_distribution_taxon
                FOREIGN KEY (taxon_id)
                REFERENCES botanical_taxa(id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """))

    valid_ids = {
        row[0]
        for row in connection.execute(text(
            "SELECT id FROM botanical_taxa"
        ))
    }

statement = text("""
    INSERT INTO botanical_distribution (
        id, taxon_id, continent_code, continent,
        region_code, region, area_code, area,
        introduced, extinct, location_doubtful
    ) VALUES (
        :id, :taxon_id, :continent_code, :continent,
        :region_code, :region, :area_code, :area,
        :introduced, :extinct, :location_doubtful
    )
    ON DUPLICATE KEY UPDATE
        taxon_id = VALUES(taxon_id),
        continent_code = VALUES(continent_code),
        continent = VALUES(continent),
        region_code = VALUES(region_code),
        region = VALUES(region),
        area_code = VALUES(area_code),
        area = VALUES(area),
        introduced = VALUES(introduced),
        extinct = VALUES(extinct),
        location_doubtful = VALUES(location_doubtful)
""")

def save_batch(batch):
    with engine.begin() as connection:
        connection.execute(statement, batch)

total = 0
skipped = 0
batch = []

print("Iniciando importacao de distribuicao...", flush=True)

with source.open("r", encoding="utf-8-sig", newline="") as file:
    reader = csv.DictReader(file, delimiter="|")

    for row in reader:
        record = {
            target: (row.get(origin) or "").strip() or None
            for target, origin in mapping.items()
        }

        if not record["id"] or record["taxon_id"] not in valid_ids:
            skipped += 1
            continue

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
    print("Registros no banco:", connection.execute(text("""
        SELECT COUNT(*) FROM botanical_distribution
    """)).scalar())

    print("Taxons com distribuicao:", connection.execute(text("""
        SELECT COUNT(DISTINCT taxon_id)
        FROM botanical_distribution
    """)).scalar())

    print("\n========== DISTRIBUICAO POR CONTINENTE ==========")

    for row in connection.execute(text("""
        SELECT continent, COUNT(*)
        FROM botanical_distribution
        GROUP BY continent
        ORDER BY COUNT(*) DESC
    """)):
        print(*row, sep=" | ")

    print("\n========== TESTE GIRASSOL ==========")

    for row in connection.execute(text("""
        SELECT continent, region, area,
               introduced, extinct, location_doubtful
        FROM botanical_distribution
        WHERE taxon_id = '2910966'
        ORDER BY continent, region, area
    """)):
        print(*row, sep=" | ")