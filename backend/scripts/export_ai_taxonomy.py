import json
import sys

from pathlib import Path
from sqlalchemy import text

ROOT = Path(__file__).resolve().parents[2]

sys.path.insert(0, str(ROOT / "backend"))

from app.database.connection import get_engine

output = ROOT / "intelligence" / "indexes" / "taxonomy.jsonl"
temporary = output.with_suffix(".tmp")

output.parent.mkdir(parents=True, exist_ok=True)

total = 0

with get_engine().connect() as connection:
    rows = connection.execution_options(
        stream_results=True
    ).execute(text("""
        SELECT
            id,
            scientific_name,
            family,
            genus
        FROM botanical_taxa
        WHERE taxon_rank = 'Species'
          AND taxon_status = 'Accepted'
        ORDER BY id
    """)).mappings()

    with temporary.open("w", encoding="utf-8") as file:
        for row in rows:
            file.write(
                json.dumps(dict(row), ensure_ascii=False, default=str)
                + "\n"
            )

            total += 1

temporary.replace(output)

print(f"Especies exportadas: {total:,}")
print(f"Arquivo: {output}")
print(f"Tamanho: {output.stat().st_size / 1024**2:.2f} MB")