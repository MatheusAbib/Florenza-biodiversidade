import os
import json
import hashlib
import gc
from pathlib import Path
from time import perf_counter

ROOT = Path(__file__).resolve().parents[1]

os.environ["HF_HOME"] = str(ROOT / "cache" / "huggingface")
os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"

import numpy as np
import torch
import open_clip
import psutil

MODEL_ID = "hf-hub:imageomics/bioclip"
BATCH_SIZE = 2
DIMENSIONS = 512
MIN_MEMORY_MB = 400

INDEX = ROOT / "indexes"
TAXONOMY = INDEX / "taxonomy.jsonl"
VECTORS = INDEX / "taxonomy_vectors.npy"
PROGRESS = INDEX / "taxonomy_progress.json"

torch.set_num_threads(1)

if not TAXONOMY.exists():
    raise RuntimeError("Exporte a taxonomia primeiro.")

with TAXONOMY.open("rb") as file:
    fingerprint = hashlib.file_digest(file, "sha256").hexdigest()

with TAXONOMY.open("r", encoding="utf-8") as file:
    total = sum(1 for line in file if line.strip())

metadata = {
    "model": MODEL_ID,
    "fingerprint": fingerprint,
    "total": total,
    "dimensions": DIMENSIONS,
    "dtype": "float16",
    "promptVersion": 1
}

def save_progress(processed):
    temporary = PROGRESS.with_suffix(".tmp")

    temporary.write_text(
        json.dumps({
            **metadata,
            "processed": processed
        }, indent=2),
        encoding="utf-8"
    )

    import time

    for attempt in range(20):
        try:
            temporary.replace(PROGRESS)
            break
        except PermissionError:
            if attempt == 19:
                raise
            time.sleep(0.5)

processed = 0

if PROGRESS.exists():
    previous = json.loads(
        PROGRESS.read_text(encoding="utf-8")
    )

    if any(previous.get(key) != value for key, value in metadata.items()):
        raise RuntimeError("Indice incompativel com a taxonomia atual.")

    if not VECTORS.exists():
        raise RuntimeError("Arquivo vetorial ausente.")

    processed = previous["processed"]

    vectors = np.lib.format.open_memmap(
        VECTORS,
        mode="r+"
    )

    if vectors.shape != (total, DIMENSIONS) or vectors.dtype != np.float16:
        raise RuntimeError("Formato vetorial incompativel.")
else:
    vectors = np.lib.format.open_memmap(
        VECTORS,
        mode="w+",
        dtype=np.float16,
        shape=(total, DIMENSIONS)
    )

    vectors.flush()
    save_progress(0)

if processed >= total:
    print("Indice taxonomico ja concluido.")
    raise SystemExit(0)

print(f"Total de especies: {total:,}", flush=True)
print(f"Vetores existentes: {processed:,}", flush=True)
print("Carregando BioCLIP...", flush=True)

model, _, preprocess = open_clip.create_model_and_transforms(
    MODEL_ID,
    device="cpu",
    cache_dir=str(ROOT / "models")
)

model.eval()

del model.visual
del preprocess
gc.collect()

print(
    f"RAM do processo: {psutil.Process().memory_info().rss / 1024**2:.0f} MB",
    flush=True
)

print(
    f"RAM disponivel: {psutil.virtual_memory().available / 1024**2:.0f} MB",
    flush=True
)

tokenizer = open_clip.get_tokenizer(MODEL_ID)

started = perf_counter()
initial = processed

def encode_batch(batch, offset):
    prompts = [
        f"a photo of {item['scientific_name']}"
        for item in batch
    ]

    tokens = tokenizer(prompts)

    with torch.inference_mode():
        embeddings = model.encode_text(tokens)

        embeddings = torch.nn.functional.normalize(
            embeddings,
            dim=-1
        )

    values = embeddings.cpu().numpy().astype(np.float16)

    vectors[offset:offset + len(batch)] = values
    vectors.flush()

    return offset + len(batch)

def report():
    elapsed = max(perf_counter() - started, 0.001)
    rate = (processed - initial) / elapsed

    if rate > 0:
        remaining = (total - processed) / rate
        eta = f"{remaining / 60:.1f} min"
    else:
        eta = "aguardando processamento"

    print(
        f"{processed:,}/{total:,} | "
        f"{processed / total * 100:.2f}% | "
        f"{rate:.1f} especies/s | "
        f"Restante: {eta}",
        flush=True
    )


try:
    with TAXONOMY.open("r", encoding="utf-8") as file:
        for _ in range(processed):
            next(file)

        batch = []

        for line in file:
            batch.append(json.loads(line))

            if len(batch) < BATCH_SIZE:
                continue

            available = psutil.virtual_memory().available / 1024**2

            if available < MIN_MEMORY_MB:
                print(
                    f"\nMemoria disponivel: {available:.0f} MB. "
                    "Processamento interrompido com seguranca."
                )

                break

            processed = encode_batch(batch, processed)
            save_progress(processed)

            batch = []

            if (processed - initial) % 256 == 0:
                report()

        else:
            if batch:
                processed = encode_batch(batch, processed)
                save_progress(processed)

except KeyboardInterrupt:
    print("\nProcessamento interrompido pelo usuario.")

finally:
    vectors.flush()
    save_progress(processed)
    report()

    print(f"Vetores armazenados: {processed:,}")

    if processed == total:
        print("Indice taxonomico concluido.")
    else:
        print("Execute novamente para continuar.")