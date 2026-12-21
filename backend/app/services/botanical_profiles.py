from app.repositories.botany import BotanyRepository
from app.repositories.botanical_profiles import BotanicalProfilesRepository
from app.services.botany import BotanyService


class BotanicalProfilesService:
    def __init__(self, session):
        self.repository = BotanicalProfilesRepository(session)
        self.taxonomy = BotanyService(
            BotanyRepository(session)
        )

    def accepted(self, taxon_id):
        return self.taxonomy.get_accepted_taxon(taxon_id)

    def names(self, taxon):
        names = [taxon["scientific_name"]]

        rows = self.repository.query("""
            SELECT DISTINCT scientific_name
            FROM botanical_taxa
            WHERE accepted_id = :id
              AND taxon_status = 'Synonym'
              AND taxon_rank = 'Species'
            ORDER BY scientific_name
        """, {"id": taxon["id"]})

        for row in rows:
            name = row["scientific_name"]

            if name not in names:
                names.append(name)

        return names

    def toxicity(self, taxon_id):
        taxon = self.accepted(taxon_id)

        return {
            "taxonId": taxon["id"],
            "scientificName": taxon["scientific_name"],
            "items": self.repository.toxicity(taxon["id"]),
            "absenceMeansSafe": False
        }

    def brazil(self, taxon_id):
        taxon = self.accepted(taxon_id)

        return {
            "taxonId": taxon["id"],
            "scientificName": taxon["scientific_name"],
            "items": self.repository.brazil(taxon["id"])
        }

    def source_profile(self, taxon_id, source):
        taxon = self.accepted(taxon_id)

        return {
            "taxonId": taxon["id"],
            "scientificName": taxon["scientific_name"],
            "data": self.repository.find_profile(
                source, self.names(taxon)
            )
        }

    def cultivation_context(self, taxon_id):
        taxon = self.accepted(taxon_id)
        genus = taxon.get("genus")
        if not genus or taxon.get("taxon_rank") != "Species":
            return {"genus": genus, "related": []}
        rows = self.repository.query("""
            SELECT DISTINCT t.id, t.scientific_name
            FROM botanical_profile_names n
            JOIN botanical_taxa t ON t.scientific_name = n.normalized_name
            WHERE n.source_id IN ('plantfolio', 'ecocrop')
              AND n.normalized_name LIKE :prefix
              AND t.genus = :genus AND t.family = :family
              AND t.taxon_rank = 'Species' AND t.taxon_status = 'Accepted'
              AND t.id <> :id
            ORDER BY t.scientific_name, t.id
            LIMIT 40
        """, {"prefix": self.repository.normalize(genus) + " %",
              "genus": genus, "family": taxon.get("family"), "id": taxon["id"]})
        related = []
        for row in rows:
            names = [row["scientific_name"]]
            care = self.repository.find_profile("plantfolio", names)
            environment = self.repository.find_profile("ecocrop", names)
            related.append({"scientificName": names[0], "care": care, "environment": environment})
        return {"genus": genus, "related": related, "limited": len(rows) == 40}

    def profile(self, taxon_id):
        taxon = self.accepted(taxon_id)
        identifier = taxon["id"]
        names = self.names(taxon)

        toxicity = self.repository.toxicity(identifier)
        brazil = self.repository.brazil(identifier)

        care = self.repository.find_profile(
            "plantfolio", names
        )

        environment = self.repository.find_profile(
            "ecocrop", names
        )

        traits = self.repository.find_profile(
            "usda", names
        )

        distribution = self.taxonomy.get_distribution(
            identifier
        )

        synonyms = self.taxonomy.get_synonyms(
            identifier, 200, 0
        )

        return {
            "requestedTaxonId": taxon_id,
            "taxon": taxon,
            "synonyms": synonyms,
            "distribution": distribution,
            "toxicity": {
                "items": toxicity,
                "absenceMeansSafe": False
            },
            "brazil": brazil,
            "care": care,
            "environment": environment,
            "traits": traits,
            "usdaExpanded": self.repository.usda_expanded(identifier),
            "availability": {
                "taxonomy": True,
                "distribution": bool(distribution["items"]),
                "toxicity": bool(toxicity),
                "brazil": bool(brazil),
                "care": care is not None,
                "environment": environment is not None,
                "traits": traits is not None
            }
        }
