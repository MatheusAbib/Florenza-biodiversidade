from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.session import get_session
from app.repositories.botany import BotanyRepository
from app.services.botany import BotanyService


router = APIRouter(
    prefix="/botany",
    tags=["Botanica"]
)


def get_service(
    session: Session = Depends(get_session)
):
    return BotanyService(
        BotanyRepository(session)
    )


@router.get("/search")
def search(
    q: str = Query(min_length=2, max_length=180),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0, le=10000),
    service: BotanyService = Depends(get_service)
):
    return service.search(q, limit, offset)


@router.get("/sources")
def sources(
    service: BotanyService = Depends(get_service)
):
    return service.get_sources()


@router.get("/species/{taxon_id}")
def species(
    taxon_id: str,
    service: BotanyService = Depends(get_service)
):
    return service.get_taxon(taxon_id)


@router.get("/species/{taxon_id}/synonyms")
def synonyms(
    taxon_id: str,
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0, le=10000),
    service: BotanyService = Depends(get_service)
):
    return service.get_synonyms(taxon_id, limit, offset)


@router.get("/species/{taxon_id}/distribution")
def distribution(
    taxon_id: str,
    service: BotanyService = Depends(get_service)
):
    return service.get_distribution(taxon_id)