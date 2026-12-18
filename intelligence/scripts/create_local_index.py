import json
import hashlib
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / "indexes"

progress = json.loads(
    (INDEX / "taxonomy_progress.json").read_text(encoding="utf-8")
)

processed = progress["processed"]

if not 0 < processed <= progress["total"]:
    raise RuntimeError("Quantidade de vetores invalida.")

source = INDEX / "taxonomy.jsonl"

with source.open("rb") as file:
    fingerprint = hashlib.file_digest(file, "sha256").hexdigest()

if fingerprint != progress["fingerprint"]:
    raise RuntimeError("Taxonomia original incompativel.")

vectors = np.load(
    INDEX / "taxonomy_vectors.npy",
    mmap_mode="r",
    allow_pickle=False
)

if vectors.shape != (progress["total"], progress["dimensions"]):
    raise RuntimeError("Dimensoes do indice invalidas.")

target = INDEX / "bioclip-local"
target.mkdir(parents=True, exist_ok=True)

taxonomy = target / "taxonomy.jsonl"

with source.open("r", encoding="utf-8") as original:
    with taxonomy.open("w", encoding="utf-8") as output:
        for _ in range(processed):
            output.write(next(original))

destination = np.lib.format.open_memmap(
    target / "taxonomy_vectors.npy",
    mode="w+",
    dtype=np.float16,
    shape=(processed, progress["dimensions"])
)

for start in range(0, processed, 256):
    end = min(start + 256, processed)
    batch = vectors[start:end]

    if not np.isfinite(batch).all():
        raise RuntimeError("Vetores invalidos encontrados.")

    if np.any(np.linalg.norm(batch.astype(np.float32), axis=1) == 0):
        raise RuntimeError("Vetores vazios encontrados.")

    destination[start:end] = batch

destination.flush()

with taxonomy.open("rb") as file:
    local_fingerprint = hashlib.file_digest(file, "sha256").hexdigest()

metadata = {
    **progress,
    "fingerprint": local_fingerprint,
    "total": processed,
    "processed": processed,
    "complete": True,
    "scope": "partial-wcvp",
    "originalTotal": progress["total"]
}

(target / "taxonomy_progress.json").write_text(
    json.dumps(metadata, indent=2),
    encoding="utf-8"
)

print("Indice local criado com sucesso.")
print(f"Especies: {processed:,}")
print(f"Dimensoes: {progress['dimensions']}")
print(f"Tamanho vetorial: {destination.nbytes / 1024**2:.2f} MB")
print(f"Diretorio: {target}")
print("Indice original preservado.")