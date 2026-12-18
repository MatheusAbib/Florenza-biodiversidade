from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_session
from app.services.botanical_profiles import BotanicalProfilesService


router = APIRouter(
    prefix="/botany/species",
    tags=["Perfis botanicos"]
)


def get_service(
    session: Session = Depends(get_session)
):
    return BotanicalProfilesService(session)


@router.get("/{taxon_id}/toxicity")
def toxicity(
    taxon_id: str,
    service: BotanicalProfilesService = Depends(get_service)
):
    return service.toxicity(taxon_id)


@router.get("/{taxon_id}/brazil")
def brazil(
    taxon_id: str,
    service: BotanicalProfilesService = Depends(get_service)
):
    return service.brazil(taxon_id)


@router.get("/{taxon_id}/care")
def care(
    taxon_id: str,
    service: BotanicalProfilesService = Depends(get_service)
):
    return service.source_profile(taxon_id, "plantfolio")


@router.get("/{taxon_id}/environment")
def environment(
    taxon_id: str,
    service: BotanicalProfilesService = Depends(get_service)
):
    return service.source_profile(taxon_id, "ecocrop")


@router.get("/{taxon_id}/traits")
def traits(
    taxon_id: str,
    service: BotanicalProfilesService = Depends(get_service)
):
    return service.source_profile(taxon_id, "usda")


@router.get("/{taxon_id}/profile")
def profile(
    taxon_id: str,
    service: BotanicalProfilesService = Depends(get_service)
):
    return service.profile(taxon_id)

@router.get("/{taxon_id}/cultivation-context")
def cultivation_context(
    taxon_id: str,
    service: BotanicalProfilesService = Depends(get_service)
):
    return service.cultivation_context(taxon_id)
