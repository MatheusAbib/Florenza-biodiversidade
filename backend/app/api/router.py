from fastapi import APIRouter

from app.api.health import router as health_router
from app.api.botany import router as botany_router
from app.api.botanical_profiles import router as profiles_router
from app.api.discovery import router as discovery_router


api_router = APIRouter(prefix="/api")

api_router.include_router(health_router)
api_router.include_router(botany_router)
api_router.include_router(profiles_router)
api_router.include_router(discovery_router)

from app.api.recognition import router as bioclip_router
api_router.include_router(bioclip_router)

from app.api.plant_health import router as plant_health_router
api_router.include_router(plant_health_router)

from app.api.plantnet import router as plantnet_router
api_router.include_router(plantnet_router)
