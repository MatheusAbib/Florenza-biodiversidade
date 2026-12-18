import asyncio
import httpx
from fastapi import APIRouter, HTTPException, Request
from app.core.config import get_settings

router = APIRouter(prefix="/recognition", tags=["Pl@ntNet oficial"])
lock = asyncio.Lock()

@router.post("/plantnet-official")
async def identify(request: Request):
    key = get_settings().plantnet_api_key
    if not key or not key.get_secret_value():
        raise HTTPException(503, "Pl@ntNet não configurado.")
    mime = request.headers.get("content-type", "").split(";")[0]
    if mime not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(415, "Formato inválido.")
    if lock.locked():
        raise HTTPException(429, "Outra análise em andamento.")
    async with lock:
        data = bytearray()
        async for chunk in request.stream():
            if len(data) + len(chunk) > 10 * 1024 * 1024:
                raise HTTPException(413, "Imagem muito grande.")
            data.extend(chunk)
        if not data:
            raise HTTPException(400, "Imagem vazia.")
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                response = await client.post(
                    "https://my-api.plantnet.org/v2/identify/all",
                    params={"api-key": key.get_secret_value(), "lang": "pt"},
                    files={"images": ("plant." + mime.split("/")[1], bytes(data), mime)},
                    data={"organs": "auto"},
                )
            if response.status_code == 404:
                return {"predictions": []}
            if response.status_code == 429:
                raise HTTPException(429, "Limite do Pl@ntNet atingido.")
            if not response.is_success:
                raise HTTPException(503, "Pl@ntNet indisponível.")
            predictions = []
            for row in response.json().get("results", [])[:20]:
                species = row.get("species", {})
                name = species.get("scientificNameWithoutAuthor")
                score = float(row.get("score", 0))
                if name and 0 <= score <= 1:
                    predictions.append({"scientificName": name, "family": species.get("family", {}).get("scientificNameWithoutAuthor", ""), "score": score})
            return {"predictions": predictions}
        except (httpx.HTTPError, ValueError, TypeError, AttributeError):
            raise HTTPException(503, "Falha na consulta Pl@ntNet.") from None
