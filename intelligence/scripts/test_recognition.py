import json
import sys

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

sys.path.insert(0, str(ROOT))

from PIL import Image
from recognition.bioclip_recognizer import BioCLIPRecognizer

if len(sys.argv) < 2:
    raise SystemExit("Informe o caminho de uma fotografia.")

path = Path(sys.argv[1])

if not path.is_file():
    raise SystemExit("Fotografia nao encontrada.")

recognizer = BioCLIPRecognizer()

print(
    f"Especies disponiveis: {len(recognizer.species):,}",
    flush=True
)

print("Analisando fotografia...", flush=True)

with Image.open(path) as image:
    candidates = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8")) if len(sys.argv) > 2 else []
    result = recognizer.recognize(image, candidates=candidates)

print(json.dumps(
    result,
    ensure_ascii=False,
    indent=2
))
