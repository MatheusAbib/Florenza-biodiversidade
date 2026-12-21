import json
import os
from pathlib import Path
from getpass import getpass

import pymysql
from dotenv import dotenv_values

backend = Path(__file__).resolve().parents[1]
config = dotenv_values(backend / ".env")

base = Path(os.environ["TEMP"]) / "florenza-usda-expansion"
source = base / "usda-normalized-profiles.json"

data = json.loads(source.read_text(encoding="utf-8"))
profiles = data["profiles"]

def raw(value):
    return json.dumps(
        value,
        ensure_ascii=False,
        separators=(",", ":")
    )

identifiers = [str(p["taxonId"]) for p in profiles]

if len(identifiers) != len(set(identifiers)):
    raise RuntimeError("Duplicate taxon identifiers")

for profile in profiles:
    normalized = raw(profile["normalizedTraits"])

    if any(char in normalized for char in ("ß", "┴", "Ú", "·", "\ufffd")):
        raise RuntimeError(
            "Possible encoding issue: " + profile["scientificName"]
        )

print("Encoding validation: OK")
print("Unique profiles:", len(profiles))

if config.get("DB_HOST") not in ("localhost", "127.0.0.1", "::1"):
    raise RuntimeError("Only local database imports are allowed")

connection = pymysql.connect(
    host=config["DB_HOST"],
    port=int(config.get("DB_PORT", 3306)),
    user=config["DB_USER"],
    password=config.get("DB_PASSWORD") or getpass("Senha do MySQL: "),
    database=config["DB_NAME"],
    charset="utf8mb4",
    autocommit=False
)

try:
    with connection.cursor() as cursor:
        cursor.execute("SELECT DATABASE()")
        print("Database:", cursor.fetchone()[0])

        cursor.execute("""
            SELECT COUNT(*) FROM botanical_usda_profiles
        """)
        previous_count = cursor.fetchone()[0]

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS botanical_usda_expanded (
                taxon_id VARCHAR(32) CHARACTER SET ascii PRIMARY KEY,
                scientific_name TEXT NOT NULL,
                dataset_version VARCHAR(50),
                normalization_version VARCHAR(50),
                normalized_traits LONGTEXT NOT NULL,
                toxicity_codes LONGTEXT NOT NULL,
                raw_data LONGTEXT NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (taxon_id)
                    REFERENCES botanical_taxa(id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        """)

        statement = """
            INSERT INTO botanical_usda_expanded (
                taxon_id,
                scientific_name,
                dataset_version,
                normalization_version,
                normalized_traits,
                toxicity_codes,
                raw_data
            ) VALUES (%s, %s, %s, %s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE
                scientific_name = VALUES(scientific_name),
                dataset_version = VALUES(dataset_version),
                normalization_version = VALUES(normalization_version),
                normalized_traits = VALUES(normalized_traits),
                toxicity_codes = VALUES(toxicity_codes),
                raw_data = VALUES(raw_data)
        """

        total = len(profiles)

        for start in range(0, total, 250):
            batch = profiles[start:start + 250]

            records = [
                (
                    str(p["taxonId"]),
                    p["scientificName"],
                    data.get("datasetVersion"),
                    data.get("normalizationVersion"),
                    raw(p["normalizedTraits"]),
                    raw(p["toxicityCodes"]),
                    raw(p)
                )
                for p in batch
            ]

            cursor.executemany(statement, records)

            print(
                f"Processed: {min(start + len(batch), total)}/{total}",
                flush=True
            )

        cursor.execute("""
            SELECT COUNT(*) FROM botanical_usda_expanded
        """)
        expanded_count = cursor.fetchone()[0]

        cursor.execute("""
            SELECT COUNT(*) FROM botanical_usda_profiles
        """)
        current_count = cursor.fetchone()[0]

        if current_count != previous_count:
            raise RuntimeError("Original USDA profiles changed")

        cursor.execute("""
            SELECT COUNT(*)
            FROM botanical_usda_expanded
            WHERE normalized_traits <> '{}'
        """)
        normalized_count = cursor.fetchone()[0]

        cursor.execute("""
            SELECT COUNT(*)
            FROM botanical_usda_expanded
            WHERE toxicity_codes <> '[]'
        """)
        toxicity_count = cursor.fetchone()[0]

        cursor.execute("""
            SELECT COUNT(*)
            FROM botanical_usda_expanded e
            JOIN botanical_taxa t ON t.id = e.taxon_id
            WHERE t.taxon_status <> 'Accepted'
               OR t.taxon_rank <> 'Species'
               OR t.scientific_name <> e.scientific_name
        """)

        if cursor.fetchone()[0] != 0:
            raise RuntimeError("Taxonomic validation failed")

        connection.commit()

        print("\n=== IMPORT COMPLETED ===")
        print("Original USDA profiles:", current_count)
        print("Expanded USDA profiles:", expanded_count)
        print("Normalized profiles:", normalized_count)
        print("Pending toxicity classifications:", toxicity_count)

        cursor.execute("""
            SELECT scientific_name, normalized_traits
            FROM botanical_usda_expanded
            WHERE scientific_name IN (
                'Lavandula stoechas',
                'Helianthus annuus',
                'Nerium oleander',
                'Eugenia uniflora'
            )
            ORDER BY scientific_name
        """)

        print("\n=== TEST SPECIES ===")

        for name, traits in cursor:
            print(name)
            print(traits)

except Exception:
    connection.rollback()
    raise

finally:
    connection.close()
