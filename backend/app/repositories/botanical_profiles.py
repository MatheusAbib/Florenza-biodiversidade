import json
import unicodedata

from sqlalchemy import text
from sqlalchemy.orm import Session


class BotanicalProfilesRepository:
    def __init__(self, session: Session):
        self.session = session

    def query(self, statement, parameters):
        rows = self.session.execute(
            text(statement), parameters
        ).mappings().all()

        return [dict(row) for row in rows]

    def toxicity(self, taxon_id):
        return self.query("""
            SELECT source_id, external_id, taxon_id,
                   scientific_name, common_name,
                   human_toxicity, animal_toxicity,
                   cat_toxicity, dog_toxicity,
                   severity, evidence, toxic_parts,
                   source_url
            FROM botanical_toxicity
            WHERE taxon_id = :id
            ORDER BY source_id, external_id
        """, {"id": taxon_id})

    def brazil(self, taxon_id):
        profiles = self.query("""
            SELECT *
            FROM botanical_brazilian_flora
            WHERE taxon_id = :id
            ORDER BY id
        """, {"id": taxon_id})

        for profile in profiles:
            parameters = {"id": profile["id"]}

            profile.pop("raw_data", None)

            profile["names"] = self.query("""
                SELECT *
                FROM botanical_brazilian_names
                WHERE flora_id = :id
            """, parameters)

            profile["distribution"] = self.query("""
                SELECT location_type, location_name
                FROM botanical_brazilian_distribution
                WHERE flora_id = :id
                ORDER BY location_type, location_name
            """, parameters)

            profile["traits"] = self.query("""
                SELECT trait_type, trait_value
                FROM botanical_brazilian_traits
                WHERE flora_id = :id
                ORDER BY trait_type, trait_value
            """, parameters)

        return profiles

    def normalize(self, value):
        value = unicodedata.normalize("NFKC", value)
        return " ".join(value.split()).casefold()

    def find_profile(self, source, names):
        tables = {
            "plantfolio": "botanical_care",
            "ecocrop": "botanical_environment",
            "usda": "botanical_usda_profiles"
        }

        table = tables[source]

        for name in names:
            normalized = self.normalize(name)

            matches = self.query("""
                SELECT profile_id, match_type
                FROM botanical_profile_names
                WHERE source_id = :source
                  AND normalized_name = :name
                  AND BINARY normalized_name = BINARY :name
                ORDER BY
                    CASE match_type
                        WHEN 'preferred' THEN 0
                        WHEN 'scientific' THEN 1
                        WHEN 'source_index' THEN 1
                        WHEN 'alias' THEN 2
                        WHEN 'primary_example' THEN 3
                        ELSE 4
                    END,
                    profile_id
            """, {
                "source": source,
                "name": normalized
            })

            if not matches:
                continue

            best_type = matches[0]["match_type"]

            identifiers = {
                row["profile_id"]
                for row in matches
                if row["match_type"] == best_type
            }

            if len(identifiers) != 1:
                continue

            profile_id = next(iter(identifiers))

            rows = self.query(
                f"SELECT * FROM {table} WHERE id = :id",
                {"id": profile_id}
            )

            if not rows:
                continue

            profile = rows[0]

            original = profile.pop("raw_data", None)

            for field in ("traits", "propagation_methods"):
                if isinstance(profile.get(field), str):
                    profile[field] = json.loads(profile[field])

            return {
                "sourceId": source,
                "matchedName": name,
                "matchType": best_type,
                "profile": profile,
                "original": json.loads(original) if original else None
            }

        return None