import os
from pathlib import Path
from time import perf_counter

ROOT = Path(__file__).resolve().parents[1]

os.environ["HF_HOME"] = str(ROOT / "cache" / "huggingface")
os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"

import torch
import open_clip
import psutil

torch.set_num_threads(4)

started = perf_counter()

print("Carregando BioCLIP...", flush=True)

model, _, preprocess = open_clip.create_model_and_transforms(
    "hf-hub:imageomics/bioclip",
    device="cpu",
    cache_dir=str(ROOT / "models")
)

model.eval()

tokenizer = open_clip.get_tokenizer(
    "hf-hub:imageomics/bioclip"
)

species = [
    "Helianthus annuus",
    "Ocimum basilicum",
    "Mentha pulegium",
    "Aloe vera",
    "Rosa canina",
    "Lavandula angustifolia"
]

tokens = tokenizer([
    f"a photo of {name}" for name in species
])

with torch.inference_mode():
    embeddings = model.encode_text(tokens)
    embeddings = torch.nn.functional.normalize(
        embeddings,
        dim=-1
    )

print("\nBioCLIP carregado com sucesso.")
print(f"Dispositivo: CPU")
print(f"Dimensoes vetoriais: {embeddings.shape[1]}")
print(f"Especies de teste: {len(species)}")
print(f"Tempo total: {perf_counter() - started:.2f}s")
print(f"RAM do processo: {psutil.Process().memory_info().rss / 1024**2:.2f} MB")
print(f"RAM disponivel: {psutil.virtual_memory().available / 1024**3:.2f} GB")