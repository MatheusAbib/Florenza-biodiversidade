import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.session import get_session


router = APIRouter(
    prefix="/botany",
    tags=["Descoberta botanica"]
)


@router.get("/common-names")
def common_names(
    q: str = Query(min_length=2, max_length=180),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0, le=10000),
    session: Session = Depends(get_session)
):
    query = " ".join(q.split())
    escaped = query.replace("!", "!!").replace("%", "!%").replace("_", "!_")

    rows = session.execute(text("""
        SELECT DISTINCT
            n.name AS common_name,
            f.id AS flora_id,
            f.scientific_name,
            f.family,
            f.genus,
            f.taxon_id,
            f.source_url
        FROM botanical_brazilian_names n
        INNER JOIN botanical_brazilian_flora f
            ON f.id = n.flora_id
        WHERE n.name_type = 'common'
          AND n.name LIKE :prefix ESCAPE '!'
        ORDER BY
            CASE WHEN n.name = :query THEN 0 ELSE 1 END,
            n.name,
            f.scientific_name,
            f.id
        LIMIT :limit OFFSET :offset
    """), {
        "query": query,
        "prefix": escaped + "%",
        "limit": limit + 1,
        "offset": offset
    }).mappings().all()

    return {
        "query": query,
        "limit": limit,
        "offset": offset,
        "hasMore": len(rows) > limit,
        "items": [dict(row) for row in rows[:limit]]
    }


def collect_statistics():
    from app.database.connection import get_engine

    engine = get_engine()

    with engine.connect() as connection:
        tables = connection.execute(text("""
            SELECT TABLE_NAME
            FROM information_schema.TABLES
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME LIKE 'botanical_%'
              AND TABLE_NAME <> 'botanical_statistics'
              AND TABLE_TYPE = 'BASE TABLE'
        """)).scalars().all()

        counts = {}

        for table in sorted(tables):
            counts[table] = connection.execute(text(
                f"SELECT COUNT(*) FROM `{table}`"
            )).scalar()

        accepted = connection.execute(text("""
            SELECT COUNT(*)
            FROM botanical_taxa
            WHERE taxon_rank = 'Species'
              AND taxon_status = 'Accepted'
        """)).scalar()

        families = connection.execute(text("""
            SELECT COUNT(DISTINCT family)
            FROM botanical_taxa
            WHERE taxon_rank = 'Species'
              AND taxon_status = 'Accepted'
              AND family IS NOT NULL
              AND family <> ''
        """)).scalar()

        linked_brazil = connection.execute(text("""
            SELECT COUNT(taxon_id)
            FROM botanical_brazilian_flora
        """)).scalar()

        linked_toxicity = connection.execute(text("""
            SELECT COUNT(taxon_id)
            FROM botanical_toxicity
        """)).scalar()

        domains = connection.execute(text("""
            SELECT location_name AS name,
                   COUNT(DISTINCT flora_id) AS total
            FROM botanical_brazilian_distribution
            WHERE location_type = 'domain'
            GROUP BY location_name
            ORDER BY total DESC
        """)).mappings().all()

        return {
            "totalRecords": sum(counts.values()),
            "totalTables": len(counts),
            "totalSources": counts.get("botanical_sources", 0),
            "acceptedSpecies": accepted,
            "families": families,
            "taxonomyRecords": counts.get("botanical_taxa", 0),
            "distributionRecords": counts.get("botanical_distribution", 0),
            "brazilianSpecies": counts.get("botanical_brazilian_flora", 0),
            "brazilianLinkedSpecies": linked_brazil,
            "toxicityRecords": counts.get("botanical_toxicity", 0),
            "toxicityLinkedRecords": linked_toxicity,
            "phytotoxins": counts.get("botanical_phytotoxins", 0),
            "cultivationProfiles": counts.get("botanical_care", 0),
            "environmentalProfiles": counts.get("botanical_environment", 0),
            "biologicalProfiles": counts.get("botanical_usda_profiles", 0),
            "brazilianDomains": [dict(row) for row in domains],
            "tables": counts
        }


def ensure_statistics_table():
    from app.database.connection import get_engine

    with get_engine().begin() as connection:
        connection.execute(text("""
            CREATE TABLE IF NOT EXISTS botanical_statistics (
                id TINYINT UNSIGNED NOT NULL,
                payload LONGTEXT NOT NULL,
                updated_at DATETIME NOT NULL,
                PRIMARY KEY (id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        """))


def refresh_statistics():
    from app.database.connection import get_engine

    ensure_statistics_table()

    result = collect_statistics()
    updated_at = datetime.now(timezone.utc)

    result["updatedAt"] = updated_at.isoformat()

    payload = json.dumps(
        result,
        ensure_ascii=False,
        default=str
    )

    with get_engine().begin() as connection:
        connection.execute(text("""
            INSERT INTO botanical_statistics (
                id,
                payload,
                updated_at
            )
            VALUES (
                1,
                :payload,
                :updated_at
            )
            ON DUPLICATE KEY UPDATE
                payload = VALUES(payload),
                updated_at = VALUES(updated_at)
        """), {
            "payload": payload,
            "updated_at": updated_at.replace(tzinfo=None)
        })

    return result


@router.get("/statistics")
def statistics(
    session: Session = Depends(get_session)
):
    try:
        payload = session.execute(text("""
            SELECT payload
            FROM botanical_statistics
            WHERE id = 1
        """)).scalar()
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Estatisticas do acervo indisponiveis."
        ) from exc

    if not payload:
        raise HTTPException(
            status_code=503,
            detail="Estatisticas ainda nao consolidadas."
        )

    return json.loads(payload)