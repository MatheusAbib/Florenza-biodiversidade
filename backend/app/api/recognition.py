import asyncio
import os
import json
import subprocess
import tempfile

from pathlib import Path
from app.core.config import get_settings

from fastapi import APIRouter, HTTPException, Request

router = APIRouter(
    prefix="/recognition",
    tags=["Reconhecimento botanico"]
)

ROOT = Path(__file__).resolve().parents[3]
INTELLIGENCE = ROOT / "intelligence"
PYTHON = INTELLIGENCE / ".venv" / "Scripts" / "python.exe"
SCRIPT = INTELLIGENCE / "scripts" / "test_recognition.py"
INDEX = INTELLIGENCE / "indexes" / "bioclip-local"

MAX_IMAGE_SIZE = 10 * 1024 * 1024
LOCK = asyncio.Lock()


@router.get("/bioclip/status")
def status():
    if not get_settings().bioclip_enabled:
        return {
            "model": "BioCLIP",
            "available": False,
            "indexedSpecies": 0,
            "device": "cpu"
        }
    metadata = INDEX / "taxonomy_progress.json"

    available = (
        PYTHON.exists()
        and SCRIPT.exists()
        and metadata.exists()
        and (INDEX / "taxonomy_vectors.npy").exists()
        and (INDEX / "taxonomy.jsonl").exists()
    )

    data = (
        json.loads(metadata.read_text(encoding="utf-8"))
        if available else {}
    )

    return {
        "model": "BioCLIP",
        "available": available,
        "indexedSpecies": data.get("processed", 0),
        "device": "cpu"
    }


@router.post("/bioclip")
async def recognize(request: Request):
    if not status()["available"]:
        raise HTTPException(503, "BioCLIP indisponivel.")

    if LOCK.locked():
        raise HTTPException(429, "Outra analise esta em andamento.")

    content_type = request.headers.get(
        "content-type", ""
    ).split(";")[0]

    if content_type not in {
        "image/jpeg",
        "image/png",
        "image/webp"
    }:
        raise HTTPException(415, "Formato de imagem invalido.")

    raw = request.query_params.get("candidates", "")
    if len(raw) > 24000:
        raise HTTPException(400, "Lista de candidatas muito grande.")
    try:
        candidates = json.loads(raw) if raw else []
        if not isinstance(candidates, list) or len(candidates) > 40 or any(
            not isinstance(name, str) or not 2 <= len(name) <= 180 or not name.isprintable()
            for name in candidates
        ):
            raise ValueError()
        candidates = list(dict.fromkeys(name.strip() for name in candidates if name.strip()))
    except (ValueError, TypeError):
        raise HTTPException(400, "Lista de candidatas invalida.")

    async with LOCK:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "image"

            size = 0

            with path.open("wb") as file:
                async for chunk in request.stream():
                    size += len(chunk)

                    if size > MAX_IMAGE_SIZE:
                        raise HTTPException(413, "Imagem muito grande.")

                    file.write(chunk)

            if size == 0:
                raise HTTPException(400, "Imagem vazia.")

            candidate_path = Path(directory) / "candidates.json"
            candidate_path.write_text(json.dumps(candidates, ensure_ascii=False), encoding="utf-8")

            env = os.environ.copy()
            env.pop("FLORENZA_SEGMENTED_IMAGE", None)

            try:
                result = await asyncio.to_thread(
                    subprocess.run,
                    [str(PYTHON), str(SCRIPT), str(path), str(candidate_path)],
                    capture_output=True,
                    text=True,
                    encoding="utf-8",
                    errors="replace",
                    timeout=90,
                    cwd=str(INTELLIGENCE),
                    env=env
                )
            except subprocess.TimeoutExpired:
                raise HTTPException(504, "Tempo de analise excedido.")

            if result.returncode != 0:
                raise HTTPException(503, "Falha na analise BioCLIP.")

            try:
                start = result.stdout.index("{")
                return json.loads(result.stdout[start:])
            except (ValueError, json.JSONDecodeError):
                raise HTTPException(502, "Resposta BioCLIP invalida.")
