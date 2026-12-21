import asyncio
import base64
import cv2
import numpy as np
from fastapi import APIRouter, HTTPException, Request, Response

router = APIRouter(prefix="/recognition", tags=["Avaliação vegetal"])
lock = asyncio.Lock()

def vegetation_mask(hsv):
    return cv2.inRange(hsv, (35, 45, 35), (95, 255, 255))

def analyze(data):
    image = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError("Imagem inválida")
    h, w = image.shape[:2]
    scale = min(1, 640 / max(h, w))
    if scale < 1:
        image = cv2.resize(image, (max(1, int(w * scale)), max(1, int(h * scale))), interpolation=cv2.INTER_AREA)
    hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)
    green = vegetation_mask(hsv)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    core = cv2.morphologyEx(green, cv2.MORPH_OPEN, kernel)
    core = cv2.erode(core, kernel)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(core)
    for i in range(1, count):
        if stats[i, cv2.CC_STAT_AREA] < max(30, green.size * .001):
            core[labels == i] = 0
    coverage = cv2.countNonZero(core) / green.size
    findings = []
    marked = image.copy()
    masks = [
        ("yellow", cv2.inRange(hsv, (19, 65, 75), (34, 255, 255)), (0, 220, 255)),
        ("brown", cv2.inRange(hsv, (3, 55, 25), (18, 255, 190)), (40, 40, 230)),
        ("pale", cv2.inRange(hsv, (0, 0, 150), (179, 65, 255)), (210, 110, 170))
    ]
    # Only enclosed non-green islands; never expand into adjacent petals or background.
    n, islands, stats, _ = cv2.connectedComponentsWithStats(cv2.bitwise_not(green), connectivity=8)
    enclosed = np.zeros_like(green)
    for i in range(1, n):
        x, y, width, height, area = stats[i]
        if x == 0 or y == 0 or x + width == green.shape[1] or y + height == green.shape[0]:
            continue
        if not 12 <= area <= green.size * .015 or min(width, height) < 3:
            continue
        region = (islands == i).astype(np.uint8) * 255
        ring_kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
        ring = cv2.subtract(cv2.dilate(region, ring_kernel), region)
        support = cv2.morphologyEx(green, cv2.MORPH_OPEN, kernel)
        if cv2.countNonZero(cv2.bitwise_and(ring, support)) / max(1, cv2.countNonZero(ring)) >= .95:
            enclosed = cv2.bitwise_or(enclosed, region)
    valid = coverage >= .08
    denominator = max(1, cv2.countNonZero(cv2.bitwise_or(green, enclosed)))
    for key, mask, color in masks:
        mask = cv2.bitwise_and(mask, enclosed)
        percent = round(100 * cv2.countNonZero(mask) / denominator, 2)
        if valid and percent >= (.1 if key == "pale" else .5):
            findings.append({"kind": key, "percent": percent})
            marked[mask > 0] = color
    overlay = cv2.addWeighted(image, .55, marked, .45, 0)
    ok, encoded = cv2.imencode(".jpg", overlay, [cv2.IMWRITE_JPEG_QUALITY, 82])
    return {"version": 5, "status": "evaluated" if valid else "insufficient", "coverage": round(coverage * 100, 2), "findings": findings, "overlay": base64.b64encode(encoded.tobytes()).decode() if ok and findings else None}

@router.post("/plant-health")
async def assess(request: Request):
    if request.headers.get("content-type", "").split(";")[0] not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(415, "Formato inválido")
    if lock.locked():
        raise HTTPException(429, "Análise em andamento")
    async with lock:
        data = bytearray()
        async for chunk in request.stream():
            if len(data)+len(chunk) > 10*1024*1024:
                raise HTTPException(413, "Imagem muito grande")
            data.extend(chunk)
        try:
            return await asyncio.to_thread(analyze, bytes(data))
        except (ValueError, cv2.error):
            raise HTTPException(400, "Imagem inválida")

def segment(data):
    image = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError("Imagem invalida")
    h, w = image.shape[:2]
    scale = min(1, 640 / max(h, w))
    image = cv2.resize(image, (max(1, int(w * scale)), max(1, int(h * scale))), interpolation=cv2.INTER_AREA)
    hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)
    green = vegetation_mask(hsv)
    coverage = cv2.countNonZero(green) / green.size
    if not .08 <= coverage <= .80:
        return None
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    mask = cv2.morphologyEx(green, cv2.MORPH_CLOSE, kernel)
    mask = cv2.dilate(mask, kernel)
    if cv2.countNonZero(mask) / mask.size > .90:
        return None
    alpha = cv2.GaussianBlur(mask, (21, 21), 0).astype(np.float32)[..., None] / 255
    background = cv2.GaussianBlur(image, (31, 31), 0).astype(np.float32)
    background = background * .45 + 128 * .55
    output = (image * alpha + background * (1 - alpha)).clip(0, 255).astype(np.uint8)
    ok, encoded = cv2.imencode(".jpg", output, [cv2.IMWRITE_JPEG_QUALITY, 92])
    return encoded.tobytes() if ok else None

@router.post("/segment")
async def segment_image(request: Request):
    if request.headers.get("content-type", "").split(";")[0] not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(415, "Formato invalido")
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > 10 * 1024 * 1024:
            raise HTTPException(413, "Imagem muito grande")
        data.extend(chunk)
    try:
        result = await asyncio.to_thread(segment, bytes(data))
    except (ValueError, cv2.error):
        raise HTTPException(400, "Imagem invalida")
    return Response(content=result, media_type="image/jpeg") if result else Response(status_code=204)