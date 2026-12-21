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

    def usda_expanded(self, taxon_id):
        rows = self.query("""
            SELECT taxon_id, scientific_name,
                   dataset_version, normalization_version,
                   normalized_traits
            FROM botanical_usda_expanded
            WHERE taxon_id = :id
        """, {"id": taxon_id})

        if not rows:
            return None

        row = rows[0]

        return {
            "taxonId": row["taxon_id"],
            "scientificName": row["scientific_name"],
            "datasetVersion": row["dataset_version"],
            "normalizationVersion": row["normalization_version"],
            "sourceId": "usda",
            "source": "USDA NRCS PLANTS Database",
            "sourceUrl": "https://plants.usda.gov/",
            "datasetUrl": "https://doi.org/10.5281/zenodo.20646743",
            "traits": json.loads(row["normalized_traits"])
        }

    def toxicity(self, taxon_id):
        rows = self.query("""
            SELECT source_id, external_id, taxon_id,
                   scientific_name, common_name,
                   human_toxicity, animal_toxicity,
                   cat_toxicity, dog_toxicity,
                   severity, evidence, toxic_parts,
                   source_url,
                   CASE WHEN source_id = 'efsa' THEN raw_data ELSE NULL END AS composition_summary
            FROM botanical_toxicity
            WHERE taxon_id = :id
            ORDER BY source_id, external_id
        """, {"id": taxon_id})

        import json

        result = []

        for row in rows:
            item = dict(row)
            raw = item.get("composition_summary")
            item["composition_summary"] = None

            if raw:
                try:
                    data = json.loads(raw)
                    if isinstance(data, dict):
                        item["composition_summary"] = data.get("summary")
                except (ValueError, TypeError):
                    pass

            result.append(item)

        usda_toxicity_rows = self.query("""
            SELECT scientific_name, toxicity_codes
            FROM botanical_usda_expanded
            WHERE taxon_id = :id
        """, {"id": taxon_id})

        levels = {
            "260413007": "Nenhuma",
            "PATO_0000394": "Leve",
            "PATO_0000395": "Moderada",
            "PATO_0000396": "Grave",
        }

        for row in usda_toxicity_rows:
            codes = json.loads(row["toxicity_codes"] or "[]")

            classifications = sorted({
                label
                for code in codes
                for suffix, label in levels.items()
                if str(code).endswith(suffix)
            })

            if not classifications:
                continue

            classification = " / ".join(classifications)

            result.append({
                "source_id": "usda",
                "external_id": "usda-toxicity-" + str(taxon_id),
                "taxon_id": taxon_id,
                "scientific_name": row["scientific_name"],
                "common_name": None,
                "human_toxicity": None,
                "animal_toxicity": None,
                "cat_toxicity": None,
                "dog_toxicity": None,
                "severity": None,
                "evidence": "Classificacao relativa USDA",
                "toxic_parts": None,
                "source_url": "https://plants.sc.egov.usda.gov/",
                "composition_summary": (
                    "Toxicidade relativa para humanos ou animais de "
                    "criacao, segundo a USDA: " + classification +
                    ". A fonte nao distingue os grupos individualmente. "
                    "Nao constitui garantia de seguranca."
                ),
            })

        return result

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