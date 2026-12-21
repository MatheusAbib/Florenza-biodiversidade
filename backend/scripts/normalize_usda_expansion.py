import json
import os
import math
from pathlib import Path
from collections import Counter, defaultdict

base = Path(os.environ["TEMP"]) / "florenza-usda-expansion"

data = json.loads(
    (base / "usda-prepared-profiles.json").read_text(encoding="utf-8")
)

def term(value):
    return value.rsplit("#", 1)[-1].rsplit("/", 1)[-1]

habits = {
    "forbHerb": "Herbácea",
    "shrub": "Arbusto",
    "graminoid": "Graminoide",
    "subshrub": "Subarbusto",
    "tree": "Árvore",
    "vine": "Trepadeira"
}

cycles = {
    "annual": "Anual",
    "biennial": "Bienal",
    "perennial": "Perene"
}

propagation = {
    "propagatedBySeedYes": "Sementes",
    "propagatedByCuttingsYes": "Estacas",
    "propagatedByBareRootYes": "Mudas de raiz nua",
    "propagatedByContainerYes": "Mudas em recipientes",
    "propagatedByBulbsYes": "Bulbos",
    "propagatedByCormsYes": "Cormos",
    "propagatedByTubersYes": "Tubérculos",
    "propagatedBySodYes": "Placas vegetadas",
    "propagatedBySprigsYes": "Fragmentos vegetativos"
}

textures = {
    "coarseSoilYes": "Grossa",
    "mediumSoilYes": "Média",
    "fineSoilYes": "Fina"
}

growth_forms = {
    "multipleStems": "Múltiplos caules",
    "singleStem": "Caule único",
    "bunch": "Touceira",
    "rhizomatous": "Rizomatosa",
    "singleCrown": "Coroa única",
    "stoloniferous": "Estolonífera",
    "thicketForming": "Forma agrupamentos densos"
}

numeric = {
    "TO_0000207": ("heightM", "foot", lambda n: n * 0.3048),
    "SoilPH": ("soilPh", "", lambda n: n),
    "PrecipitationTolerance": (
        "precipitationMm", "inch", lambda n: n * 25.4
    ),
    "SoilDepth": ("soilDepthCm", "inch", lambda n: n * 2.54),
    "TemperatureTolerance": (
        "temperatureToleranceC", "UO_0000195",
        lambda n: (n - 32) * 5 / 9
    ),
    "FrostFreeDays": (
        "frostFreeDays", "UO_0000033", lambda n: n
    ),
    "PlantingDensity": (
        "plantingDensityHa", "perAcre",
        lambda n: n * 2.47105381
    )
}

stats = Counter()
pending = Counter()
profiles = []

for profile in data["profiles"]:
    traits = defaultdict(set)
    toxicity_codes = set()

    for item in profile["attributes"]:
        kind = term(item["type"])
        value = term(item["value"])
        unit = term(item["unit"] or "")

        if kind == "PlantHabit" and value in habits:
            traits["plantHabit"].add(habits[value])

        elif kind == "TO_0002725" and value in cycles:
            traits["lifeCycle"].add(cycles[value])

        elif kind == "PropagationMethod":
            if value in propagation:
                traits["propagationMethods"].add(propagation[value])

        elif kind == "SoilRequirements":
            if value in textures:
                traits["soilTexture"].add(textures[value])

        elif kind == "PrimaryGrowthForm" and value in growth_forms:
            traits["growthForm"].add(growth_forms[value])

        elif kind == "HumanLivestockToxicity":
            toxicity_codes.add(item["value"])

        elif kind in numeric:
            field, expected_unit, convert = numeric[kind]

            if unit != expected_unit:
                pending[(kind, unit)] += 1
                continue

            try:
                number = float(item["value"])

                if math.isfinite(number):
                    traits[field].add(round(convert(number), 2))

            except ValueError:
                pending[(kind, value)] += 1

        else:
            pending[(kind, value)] += 1

    normalized = {
        key: sorted(values)
        for key, values in traits.items()
        if values
    }

    for key in normalized:
        stats[key] += 1

    if toxicity_codes:
        stats["toxicityPending"] += 1

    profiles.append({
        **profile,
        "normalizedTraits": normalized,
        "toxicityCodes": sorted(toxicity_codes)
    })

output = base / "usda-normalized-profiles.json"

data["profiles"] = profiles
data["normalizationVersion"] = "1.0"

output.write_text(
    json.dumps(data, ensure_ascii=False, separators=(",", ":")),
    encoding="utf-8"
)

print("\n=== NORMALIZATION RESULT ===")
print("Total profiles:", len(profiles))
print("Profiles with normalized traits:", sum(
    bool(p["normalizedTraits"]) for p in profiles
))

for key, count in stats.most_common():
    print(key, count)

print("\n=== TEST SPECIES ===")

targets = {
    "Lavandula stoechas",
    "Lavandula angustifolia",
    "Monstera deliciosa",
    "Helianthus annuus",
    "Ocimum basilicum",
    "Eugenia uniflora",
    "Nerium oleander"
}

for profile in profiles:
    if profile["scientificName"] in targets:
        print("\n" + profile["scientificName"])
        print(json.dumps(
            profile["normalizedTraits"],
            ensure_ascii=False,
            indent=2
        ))
        print("Toxicity:", profile["toxicityCodes"])

print("\n=== PENDING ATTRIBUTES ===")
print("Distinct pending combinations:", len(pending))

print("\nPackage:", output)
print("Size MB:", round(output.stat().st_size / 1048576, 2))

