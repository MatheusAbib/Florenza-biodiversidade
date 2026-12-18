from sqlalchemy import text
from sqlalchemy.orm import Session


class BotanyRepository:
    def __init__(self, session: Session):
        self.session = session

    def search(self, query: str, limit: int, offset: int):
        statement = text("""
            SELECT id, scientific_name, authors,
                   family, genus, taxon_rank,
                   taxon_status, accepted_id
            FROM botanical_taxa
            WHERE scientific_name LIKE :prefix
              AND taxon_rank = 'Species'
              AND taxon_status IN ('Accepted', 'Synonym')
            ORDER BY
                CASE WHEN scientific_name = :query THEN 0 ELSE 1 END,
                CASE WHEN taxon_status = 'Accepted' THEN 0 ELSE 1 END,
                scientific_name,
                id
            LIMIT :limit OFFSET :offset
        """)

        escaped = query.replace("!", "!!").replace("%", "!%").replace("_", "!_")

        statement = text(str(statement).replace(
            "LIKE :prefix", "LIKE :prefix ESCAPE '!'"
        ))

        return self.session.execute(statement, {
            "query": query,
            "prefix": escaped + "%",
            "limit": limit,
            "offset": offset
        }).mappings().all()

    def get_taxon(self, taxon_id: str):
        return self.session.execute(text("""
            SELECT id, source_id, scientific_name,
                   authors, taxon_rank, taxon_status,
                   family, genus, accepted_id, parent_id,
                   ipni_id, powo_id, life_form,
                   climate, geographic_area
            FROM botanical_taxa
            WHERE id = :id
        """), {"id": taxon_id}).mappings().first()

    def get_synonyms(self, taxon_id: str, limit: int, offset: int):
        return self.session.execute(text("""
            SELECT id, scientific_name, authors,
                   taxon_rank, taxon_status
            FROM botanical_taxa
            WHERE accepted_id = :id
              AND taxon_status = 'Synonym'
            ORDER BY scientific_name, id
            LIMIT :limit OFFSET :offset
        """), {
            "id": taxon_id,
            "limit": limit,
            "offset": offset
        }).mappings().all()

    def get_distribution(self, taxon_id: str):
        return self.session.execute(text("""
            SELECT continent_code, continent,
                   region_code, region,
                   area_code, area,
                   introduced, extinct,
                   location_doubtful
            FROM botanical_distribution
            WHERE taxon_id = :id
            ORDER BY continent, region, area
        """), {"id": taxon_id}).mappings().all()

    def get_sources(self):
        return self.session.execute(text("""
            SELECT id, name, version, website
            FROM botanical_sources
            ORDER BY name
        """)).mappings().all()