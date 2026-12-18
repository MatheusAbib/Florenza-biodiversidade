import json
import sys

from pathlib import Path
from time import perf_counter

sys.path.insert(
    0,
    str(Path(__file__).resolve().parents[1])
)

from app.api.discovery import refresh_statistics


def main():
    started = perf_counter()

    print("Consolidando estatisticas do acervo...")

    result = refresh_statistics()

    print(json.dumps(
        result,
        ensure_ascii=False,
        indent=2
    ))

    elapsed = perf_counter() - started

    print(f"\nEstatisticas atualizadas em {elapsed:.2f}s.")


if __name__ == "__main__":
    main()