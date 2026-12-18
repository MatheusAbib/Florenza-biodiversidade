from fastapi import HTTPException
from app.repositories.botany import BotanyRepository


class BotanyService:
    def __init__(self, repository: BotanyRepository):
        self.repository = repository

    def search(self, query: str, limit: int, offset: int):
        query = " ".join(query.split())

        if len(query) < 2:
            raise HTTPException(
                status_code=422,
                detail="Informe pelo menos dois caracteres."
            )

        rows = self.repository.search(
            query, limit + 1, offset
        )

        return {
            "query": query,
            "limit": limit,
            "offset": offset,
            "hasMore": len(rows) > limit,
            "items": [dict(row) for row in rows[:limit]]
        }

    def get_taxon(self, taxon_id: str):
        row = self.repository.get_taxon(taxon_id)

        if row is None:
            raise HTTPException(
                status_code=404,
                detail="Taxon nao encontrado."
            )

        return dict(row)

    def get_accepted_taxon(self, taxon_id: str):
        taxon = self.get_taxon(taxon_id)

        if taxon["taxon_status"] == "Accepted":
            return taxon

        if taxon["accepted_id"]:
            accepted = self.get_taxon(taxon["accepted_id"])

            if accepted["taxon_status"] == "Accepted":
                return accepted

        raise HTTPException(
            status_code=422,
            detail="Taxon sem identidade aceita confirmada."
        )

    def get_synonyms(self, taxon_id: str, limit: int, offset: int):
        taxon = self.get_accepted_taxon(taxon_id)

        rows = self.repository.get_synonyms(
            taxon["id"], limit + 1, offset
        )

        return {
            "taxonId": taxon["id"],
            "scientificName": taxon["scientific_name"],
            "limit": limit,
            "offset": offset,
            "hasMore": len(rows) > limit,
            "items": [dict(row) for row in rows[:limit]]
        }

    def get_distribution(self, taxon_id: str):
        taxon = self.get_accepted_taxon(taxon_id)

        rows = self.repository.get_distribution(taxon["id"])

        return {
            "taxonId": taxon["id"],
            "scientificName": taxon["scientific_name"],
            "total": len(rows),
            "items": [dict(row) for row in rows]
        }

    def get_sources(self):
        return {
            "items": [
                dict(row)
                for row in self.repository.get_sources()
            ]
        }