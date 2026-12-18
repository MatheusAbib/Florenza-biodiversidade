import json
import math
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import text
from app.database.connection import get_engine

root = Path(__file__).resolve().parents[2]
base = root / "public" / "data"

engine = get_engine()

def load(path):
    return json.loads(
        path.read_text(encoding="utf-8-sig")
    )

def raw(value):
    return json.dumps(value, ensure_ascii=False)

def normalize(value):
    value = unicodedata.normalize("NFKC", str(value or ""))
    value = re.sub(r"\s+", " ", value.strip())
    return value.casefold()

def number(value):
    try:
        result = float(value)
        return result if math.isfinite(result) else None
    except (ValueError, TypeError):
        return None

def interval(value):
    if not isinstance(value, list) or len(value) != 2:
        return None, None

    minimum, maximum = map(number, value)

    if minimum is None or maximum is None or minimum > maximum:
        return None, None

    return minimum, maximum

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

plantfolio = load(base / "plantfolio.json")
ecocrop = load(base / "ecocrop.json")
ecocrop_aliases = load(base / "ecocrop-aliases.json")
usda = load(base / "usda" / "profiles.json")

definitions = [
    """
    CREATE TABLE IF NOT EXISTS botanical_care (
        id VARCHAR(150) PRIMARY KEY,
        source_id VARCHAR(32) CHARACTER SET ascii NOT NULL,
        type_name TEXT,
        description TEXT,
        common_examples TEXT,
        care_tips TEXT,
        origin TEXT,
        spring_interval INT,
        summer_interval INT,
        fall_interval INT,
        winter_interval INT,
        light_preference VARCHAR(100),
        humidity_preference VARCHAR(100),
        temperature_min DOUBLE,
        temperature_max DOUBLE,
        toxicity VARCHAR(100),
        soil_ph VARCHAR(100),
        drainage VARCHAR(100),
        watering_method VARCHAR(100),
        growth_rate VARCHAR(100),
        propagation_methods TEXT,
        raw_data LONGTEXT,
        FOREIGN KEY (source_id) REFERENCES botanical_sources(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """,
    """
    CREATE TABLE IF NOT EXISTS botanical_environment (
        id VARCHAR(100) PRIMARY KEY,
        source_id VARCHAR(32) CHARACTER SET ascii NOT NULL,
        scientific_name TEXT NOT NULL,
        authorship TEXT,
        family TEXT,
        common_names TEXT,
        synonyms TEXT,
        optimal_temperature_min DOUBLE,
        optimal_temperature_max DOUBLE,
        tolerated_temperature_min DOUBLE,
        tolerated_temperature_max DOUBLE,
        optimal_rainfall_min DOUBLE,
        optimal_rainfall_max DOUBLE,
        tolerated_rainfall_min DOUBLE,
        tolerated_rainfall_max DOUBLE,
        optimal_ph_min DOUBLE,
        optimal_ph_max DOUBLE,
        tolerated_ph_min DOUBLE,
        tolerated_ph_max DOUBLE,
        maximum_altitude DOUBLE,
        light_min TEXT,
        light_max TEXT,
        drainage TEXT,
        fertility TEXT,
        soil_texture TEXT,
        life_cycle TEXT,
        life_form TEXT,
        climate_zones TEXT,
        raw_data LONGTEXT,
        INDEX idx_environment_name (scientific_name(191)),
        FOREIGN KEY (source_id) REFERENCES botanical_sources(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """,
    """
    CREATE TABLE IF NOT EXISTS botanical_usda_profiles (
        id VARCHAR(100) PRIMARY KEY,
        source_id VARCHAR(32) CHARACTER SET ascii NOT NULL,
        scientific_name TEXT,
        common_name TEXT,
        family TEXT,
        traits LONGTEXT,
        raw_data LONGTEXT,
        INDEX idx_usda_name (scientific_name(191)),
        FOREIGN KEY (source_id) REFERENCES botanical_sources(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """,
    """
    CREATE TABLE IF NOT EXISTS botanical_profile_names (
        id INT AUTO_INCREMENT PRIMARY KEY,
        source_id VARCHAR(32) CHARACTER SET ascii NOT NULL,
        profile_id VARCHAR(150) NOT NULL,
        scientific_name TEXT NOT NULL,
        normalized_name TEXT NOT NULL,
        match_type VARCHAR(30) CHARACTER SET ascii NOT NULL,
        INDEX idx_profile_name (normalized_name(191)),
        INDEX idx_profile_source (source_id),
        INDEX idx_profile_id (profile_id),
        FOREIGN KEY (source_id) REFERENCES botanical_sources(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """
]

with engine.begin() as connection:
    for definition in definitions:
        connection.execute(text(definition))

sources = [
    {
        "id": "plantfolio",
        "name": "Plantfolio",
        "version": None,
        "website": "https://github.com/Luminoid/plantfolio-common-plants",
        "description": "Cultivation dataset. License: CC BY-NC-SA 4.0."
    },
    {
        "id": "ecocrop",
        "name": "FAO EcoCrop",
        "version": None,
        "website": "https://github.com/OpenCLIM/ecocrop",
        "description": "Environmental requirements and crop tolerances."
    },
    {
        "id": "usda",
        "name": usda.get("source", "USDA NRCS PLANTS Database"),
        "version": usda.get("generatedAt"),
        "website": usda.get("sourceUrl"),
        "description": raw({
            key: value
            for key, value in usda.items()
            if key not in ("profiles", "index")
        })
    }
]

profile_names = set()

def add_name(source, profile_id, name, match_type):
    if not name or not str(name).strip():
        return

    profile_names.add((
        source,
        str(profile_id),
        str(name).strip(),
        normalize(name),
        match_type
    ))

with engine.begin() as connection:
    for source in sources:
        upsert(connection, "botanical_sources", source)

    print("Importando Plantfolio...", flush=True)

    care_ids = set()

    for row in plantfolio:
        profile_id = str(row["id"])
        care_ids.add(profile_id)

        minimum, maximum = interval(
            row.get("temperaturePreference")
        )

        upsert(connection, "botanical_care", {
            "id": profile_id,
            "source_id": "plantfolio",
            "type_name": row.get("typeName"),
            "description": row.get("description"),
            "common_examples": row.get("commonExamples"),
            "care_tips": row.get("careTips"),
            "origin": row.get("origin"),
            "spring_interval": number(row.get("springInterval")),
            "summer_interval": number(row.get("summerInterval")),
            "fall_interval": number(row.get("fallInterval")),
            "winter_interval": number(row.get("winterInterval")),
            "light_preference": row.get("lightPreference"),
            "humidity_preference": row.get("humidityPreference"),
            "temperature_min": minimum,
            "temperature_max": maximum,
            "toxicity": row.get("plantToxicity"),
            "soil_ph": row.get("soilPhPreference"),
            "drainage": row.get("drainagePreference"),
            "watering_method": row.get("wateringMethod"),
            "growth_rate": row.get("growthRate"),
            "propagation_methods": raw(
                row.get("propagationMethods") or []
            ),
            "raw_data": raw(row)
        })

        primary = str(
            row.get("commonExamples") or ""
        ).split("(")[0].strip()

        add_name(
            "plantfolio", profile_id,
            primary, "primary_example"
        )

        add_name(
            "plantfolio", profile_id,
            row.get("typeName"), "profile_name"
        )

    care_api = (
        root / "src" / "core" / "api" / "plantCareApi.ts"
    ).read_text(encoding="utf-8-sig")

    preferred = re.search(
        r"const preferredEntries[^{]*\{(.*?)\}",
        care_api,
        re.S
    )

    if not preferred:
        raise RuntimeError("Plantfolio preferredEntries not found")

    preferred_count = 0

    for name, profile_id in re.findall(
        r"'([^']+)'\s*:\s*'([^']+)'",
        preferred.group(1)
    ):
        if profile_id in care_ids:
            add_name(
                "plantfolio", profile_id,
                name, "preferred"
            )
            preferred_count += 1

    print("Plantfolio:", len(plantfolio))
    print("Mapeamentos preferenciais:", preferred_count)

    print("Importando EcoCrop...", flush=True)

    environmental_names = {}

    for row in ecocrop:
        profile_id = str(row["EcoPortCode"])
        name = row["ScientificName"]

        environmental_names.setdefault(
            normalize(name), []
        ).append(profile_id)

        upsert(connection, "botanical_environment", {
            "id": profile_id,
            "source_id": "ecocrop",
            "scientific_name": name,
            "authorship": row.get("AUTH"),
            "family": row.get("FAMNAME"),
            "common_names": row.get("COMNAME"),
            "synonyms": row.get("SYNO"),
            "optimal_temperature_min": number(row.get("TOPMN")),
            "optimal_temperature_max": number(row.get("TOPMX")),
            "tolerated_temperature_min": number(row.get("TMIN")),
            "tolerated_temperature_max": number(row.get("TMAX")),
            "optimal_rainfall_min": number(row.get("ROPMN")),
            "optimal_rainfall_max": number(row.get("ROPMX")),
            "tolerated_rainfall_min": number(row.get("RMIN")),
            "tolerated_rainfall_max": number(row.get("RMAX")),
            "optimal_ph_min": number(row.get("PHOPMN")),
            "optimal_ph_max": number(row.get("PHOPMX")),
            "tolerated_ph_min": number(row.get("PHMIN")),
            "tolerated_ph_max": number(row.get("PHMAX")),
            "maximum_altitude": number(row.get("ALTMX")),
            "light_min": row.get("LIOPMN"),
            "light_max": row.get("LIOPMX"),
            "drainage": row.get("DRA"),
            "fertility": row.get("FER"),
            "soil_texture": row.get("TEXT"),
            "life_cycle": row.get("LISPA"),
            "life_form": row.get("LIFO"),
            "climate_zones": row.get("CLIZ"),
            "raw_data": raw(row)
        })

        add_name(
            "ecocrop", profile_id,
            name, "scientific"
        )

    alias_count = 0

    for alias, original in ecocrop_aliases.items():
        matches = environmental_names.get(
            normalize(original), []
        )

        if len(matches) == 1:
            add_name(
                "ecocrop", matches[0],
                alias, "alias"
            )
            alias_count += 1

    print("EcoCrop:", len(ecocrop))
    print("Sinonimos vinculados:", alias_count)

    print("Importando USDA...", flush=True)

    profiles = usda["profiles"]
    index = usda["index"]

    if not isinstance(profiles, dict):
        raise RuntimeError("Invalid USDA profiles structure")

    for profile_id, row in profiles.items():
        upsert(connection, "botanical_usda_profiles", {
            "id": str(profile_id),
            "source_id": "usda",
            "scientific_name": row.get("scientificName"),
            "common_name": row.get("commonName"),
            "family": row.get("family"),
            "traits": raw(row.get("traits") or {}),
            "raw_data": raw(row)
        })

    usda_index_count = 0

    for name, profile_id in index.items():
        if str(profile_id) in profiles:
            add_name(
                "usda", profile_id,
                name, "source_index"
            )
            usda_index_count += 1

    print("USDA:", len(profiles))
    print("Nomes USDA indexados:", usda_index_count)

    print("Atualizando indice de consulta...", flush=True)

    connection.execute(text("""
        DELETE FROM botanical_profile_names
        WHERE source_id IN ('plantfolio', 'ecocrop', 'usda')
    """))

    records = [
        {
            "source_id": source,
            "profile_id": profile_id,
            "scientific_name": name,
            "normalized_name": normalized,
            "match_type": match_type
        }
        for source, profile_id, name, normalized, match_type
        in sorted(profile_names)
    ]

    statement = text("""
        INSERT INTO botanical_profile_names (
            source_id, profile_id, scientific_name,
            normalized_name, match_type
        ) VALUES (
            :source_id, :profile_id, :scientific_name,
            :normalized_name, :match_type
        )
    """)

    for start in range(0, len(records), 1000):
        connection.execute(
            statement,
            records[start:start + 1000]
        )

print("\n========== IMPORTACAO CONCLUIDA ==========")

with engine.connect() as connection:
    for table in (
        "botanical_care",
        "botanical_environment",
        "botanical_usda_profiles",
        "botanical_profile_names"
    ):
        count = connection.execute(text(
            f"SELECT COUNT(*) FROM {table}"
        )).scalar()

        print(f"{table}: {count}")

    print("\n========== INDICE POR FONTE ==========")

    for row in connection.execute(text("""
        SELECT source_id, match_type, COUNT(*)
        FROM botanical_profile_names
        GROUP BY source_id, match_type
        ORDER BY source_id, match_type
    """)):
        print(*row, sep=" | ")

    print("\n========== TESTE GIRASSOL ==========")

    for row in connection.execute(text("""
        SELECT source_id, profile_id,
               scientific_name, match_type
        FROM botanical_profile_names
        WHERE normalized_name = 'helianthus annuus'
    """)):
        print(*row, sep=" | ")

    print("\n========== TESTE QUIABO ==========")

    for row in connection.execute(text("""
        SELECT scientific_name,
               optimal_temperature_min,
               optimal_temperature_max,
               optimal_rainfall_min,
               optimal_rainfall_max,
               optimal_ph_min,
               optimal_ph_max
        FROM botanical_environment
        WHERE scientific_name = 'Abelmoschus esculentus'
    """)):
        print(*row, sep=" | ")

    print("\n========== AMOSTRA USDA ==========")

    for row in connection.execute(text("""
        SELECT id, scientific_name, common_name, family
        FROM botanical_usda_profiles
        LIMIT 5
    """)):
        print(*row, sep=" | ")

    print("\n========== TOTAL GERAL DO BANCO ==========")

    tables = connection.execute(text("""
        SELECT TABLE_NAME
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME LIKE 'botanical_%'
          AND TABLE_TYPE = 'BASE TABLE'
    """)).scalars().all()

    total = 0

    for table in sorted(tables):
        count = connection.execute(text(
            f"SELECT COUNT(*) FROM `{table}`"
        )).scalar()

        total += count
        print(f"{table}: {count:,}")

    print("TOTAL:", f"{total:,}")