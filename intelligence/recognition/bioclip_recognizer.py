import os
import json
import hashlib
from pathlib import Path
from time import perf_counter

ROOT = Path(__file__).resolve().parents[1]

os.environ["HF_HOME"] = str(ROOT / "cache" / "huggingface")
os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"

import numpy as np
import torch
import open_clip

from PIL import Image, ImageOps

MODEL_ID = "hf-hub:imageomics/bioclip"
INDEX = ROOT / "indexes" / "bioclip-local"

torch.set_num_threads(1)


class BioCLIPRecognizer:
    def __init__(self):
        self.model = None
        self.preprocess = None
        self.tokenizer = None

        self.metadata = json.loads(
            (INDEX / "taxonomy_progress.json").read_text(
                encoding="utf-8"
            )
        )

        taxonomy = INDEX / "taxonomy.jsonl"

        with taxonomy.open("rb") as file:
            fingerprint = hashlib.file_digest(
                file, "sha256"
            ).hexdigest()

        if fingerprint != self.metadata["fingerprint"]:
            raise RuntimeError("Taxonomia incompativel.")

        if self.metadata["model"] != MODEL_ID:
            raise RuntimeError("Modelo incompativel.")

        with taxonomy.open("r", encoding="utf-8") as file:
            self.species = [
                json.loads(line)
                for line in file
                if line.strip()
            ]

        self.vectors = np.load(
            INDEX / "taxonomy_vectors.npy",
            mmap_mode="r",
            allow_pickle=False
        )

        expected = (
            len(self.species),
            self.metadata["dimensions"]
        )

        if self.vectors.shape != expected:
            raise RuntimeError("Indice vetorial invalido.")

        if len(self.species) != self.metadata["processed"]:
            raise RuntimeError("Indice incompleto.")

    def load_model(self):
        if self.model is not None:
            return

        model, _, preprocess = (
            open_clip.create_model_and_transforms(
                MODEL_ID,
                device="cpu",
                cache_dir=str(ROOT / "models")
            )
        )

        model.eval()

        self.model = model
        self.preprocess = preprocess
        self.tokenizer = open_clip.get_tokenizer(MODEL_ID)

    def candidate_scores(self, names, query, global_scores):
        indexed = {row["scientific_name"].casefold(): i for i, row in enumerate(self.species)}
        cache = ROOT / "cache" / "bioclip-directed-v1"
        cache.mkdir(parents=True, exist_ok=True)
        results = []
        for name in dict.fromkeys(names):
            index = indexed.get(name.casefold())
            if index is not None:
                score = float(global_scores[index])
            else:
                key = hashlib.sha256((MODEL_ID + "|a photo of " + name).encode("utf-8")).hexdigest()
                path = cache / (key + ".npy")
                vector = None
                if path.exists():
                    try:
                        cached = np.load(path, allow_pickle=False)
                        if cached.shape == query.shape and np.isfinite(cached).all() and np.linalg.norm(cached) > 0:
                            vector = cached.astype(np.float32)
                    except (OSError, ValueError):
                        pass
                if vector is None:
                    with torch.inference_mode():
                        tokens = self.tokenizer(["a photo of " + name])
                        vector = torch.nn.functional.normalize(self.model.encode_text(tokens), dim=-1).cpu().numpy()[0].astype(np.float32)
                    try:
                        temporary = path.with_suffix(".tmp")
                        with temporary.open("wb") as file:
                            np.save(file, vector, allow_pickle=False)
                        temporary.replace(path)
                    except OSError:
                        pass
                score = float(vector @ query / max(float(np.linalg.norm(vector)), 1e-12))
            results.append({"scientificName": name, "similarity": round(float(np.clip(score, -1, 1)), 6)})
        results.sort(key=lambda item: item["similarity"], reverse=True)
        for rank, item in enumerate(results, 1):
            item["rank"] = rank
        return results

    def recognize(self, image, limit=8, candidates=None):
        started = perf_counter()

        self.load_model()

        image = ImageOps.exif_transpose(image).convert("RGB")

        tensor = self.preprocess(image).unsqueeze(0)

        with torch.inference_mode():
            embedding = self.model.encode_image(tensor)

            embedding = torch.nn.functional.normalize(
                embedding,
                dim=-1
            )

        query = embedding.cpu().numpy()[0].astype(
            np.float32
        )

        segmented_used = False
        segmented_path = os.environ.get("FLORENZA_SEGMENTED_IMAGE")
        if segmented_path:
            try:
                with Image.open(segmented_path) as segmented:
                    extra = self.preprocess(segmented.convert("RGB")).unsqueeze(0)
                with torch.inference_mode():
                    vector = torch.nn.functional.normalize(self.model.encode_image(extra), dim=-1).cpu().numpy()[0].astype(np.float32)
                if np.isfinite(vector).all():
                    mixed = .75 * query + .25 * vector
                    query = mixed / max(float(np.linalg.norm(mixed)), 1e-12)
                    segmented_used = True
            except (OSError, ValueError, RuntimeError):
                pass

        scores = np.empty(
            len(self.species),
            dtype=np.float32
        )

        for start in range(0, len(self.species), 512):
            end = min(start + 512, len(self.species))

            batch = self.vectors[start:end].astype(
                np.float32
            )

            norms = np.linalg.norm(batch, axis=1)

            scores[start:end] = (
                batch @ query
            ) / np.maximum(norms, 1e-12)

        limit = max(1, min(limit, len(self.species)))

        indices = np.argsort(scores)[::-1][:limit]

        predictions = []

        for rank, index in enumerate(indices, start=1):
            species = self.species[int(index)]

            predictions.append({
                "rank": rank,
                "taxonId": species["id"],
                "scientificName": species["scientific_name"],
                "family": species.get("family"),
                "genus": species.get("genus"),
                "similarity": round(
                    float(np.clip(scores[index], -1, 1)),
                    6
                )
            })

        directed = self.candidate_scores(
            list(dict.fromkeys([*(candidates or []), *(item["scientificName"] for item in predictions)])),
            query, scores
        ) if candidates else []

        return {
            "directedPredictions": directed,
            "segmentedView": segmented_used,
            "model": "BioCLIP",
            "indexedSpecies": len(self.species),
            "scope": self.metadata["scope"],
            "durationMs": round(
                (perf_counter() - started) * 1000
            ),
            "predictions": predictions
        }
