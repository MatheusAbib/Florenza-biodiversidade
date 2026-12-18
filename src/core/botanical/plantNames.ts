interface PlantNameEntry {
  scientificName: string
  preferred: string
  alternatives: string[]
}

export const plantNamesCatalog: PlantNameEntry[] = [
  {
    scientificName: 'Zamioculcas zamiifolia',
    preferred: 'Zamioculca',
    alternatives: ['Zamioculcas', 'Brilhante']
  },
  {
    scientificName: 'Helianthus annuus',
    preferred: 'Girassol',
    alternatives: []
  },
  {
    scientificName: 'Monstera deliciosa',
    preferred: 'Costela-de-adão',
    alternatives: []
  },
  {
    scientificName: 'Dracaena trifasciata',
    preferred: 'Espada-de-são-jorge',
    alternatives: ['Língua-de-sogra']
  },
  {
    scientificName: 'Sansevieria trifasciata',
    preferred: 'Espada-de-são-jorge',
    alternatives: ['Língua-de-sogra']
  },
  {
    scientificName: 'Aloe vera',
    preferred: 'Babosa',
    alternatives: ['Aloe vera']
  },
  {
    scientificName: 'Epipremnum aureum',
    preferred: 'Jiboia',
    alternatives: ['Jiboia-verde']
  },
  {
    scientificName: 'Spathiphyllum wallisii',
    preferred: 'Lírio-da-paz',
    alternatives: []
  },
  {
    scientificName: 'Ficus elastica',
    preferred: 'Falsa-seringueira',
    alternatives: ['Árvore-da-borracha']
  },
  {
    scientificName: 'Chlorophytum comosum',
    preferred: 'Clorofito',
    alternatives: ['Gravatinha', 'Planta-aranha']
  },
  {
    scientificName: 'Tradescantia zebrina',
    preferred: 'Lambari-roxo',
    alternatives: ['Lambari']
  },
  {
    scientificName: 'Cestrum nocturnum',
    preferred: 'Dama-da-noite',
    alternatives: ['Jasmim-da-noite']
  },
  {
    scientificName: 'Hibiscus rosa-sinensis',
    preferred: 'Hibisco',
    alternatives: ['Mimo-de-vênus']
  },
  {
    scientificName: 'Lavandula angustifolia',
    preferred: 'Lavanda',
    alternatives: ['Alfazema']
  },
  {
    scientificName: 'Salvia rosmarinus',
    preferred: 'Alecrim',
    alternatives: []
  },
  {
    scientificName: 'Rosmarinus officinalis',
    preferred: 'Alecrim',
    alternatives: []
  },
  {
    scientificName: 'Ocimum basilicum',
    preferred: 'Manjericão',
    alternatives: ['Alfavaca']
  },
  {
    scientificName: 'Mentha spicata',
    preferred: 'Hortelã-verde',
    alternatives: ['Hortelã']
  },
  {
    scientificName: 'Mangifera indica',
    preferred: 'Mangueira',
    alternatives: []
  },
  {
    scientificName: 'Carica papaya',
    preferred: 'Mamoeiro',
    alternatives: []
  },
  {
    scientificName: 'Psidium guajava',
    preferred: 'Goiabeira',
    alternatives: []
  },
  {
    scientificName: 'Passiflora edulis',
    preferred: 'Maracujazeiro',
    alternatives: ['Maracujá']
  },
  {
    scientificName: 'Coffea arabica',
    preferred: 'Cafeeiro',
    alternatives: ['Café-arábica']
  },
  {
    scientificName: 'Araucaria angustifolia',
    preferred: 'Araucária',
    alternatives: ['Pinheiro-do-paraná']
  },
  {
    scientificName: 'Handroanthus albus',
    preferred: 'Ipê-amarelo',
    alternatives: []
  },
  {
    scientificName: 'Paubrasilia echinata',
    preferred: 'Pau-brasil',
    alternatives: []
  },
  {
    scientificName: 'Eugenia uniflora',
    preferred: 'Pitangueira',
    alternatives: []
  },
  {
    scientificName: 'Plinia cauliflora',
    preferred: 'Jabuticabeira',
    alternatives: []
  }
]

export function normalizePlantName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-\u2010-\u2015]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('pt-BR')
}

export function getCatalogPlant(scientificName: string) {
  const name = normalizePlantName(scientificName)

  return plantNamesCatalog.find(
    entry => normalizePlantName(entry.scientificName) === name
  ) ?? null
}

export function uniquePlantNames(names: string[]): string[] {
  const result = new Map<string, string>()

  for (const value of names) {
    const name = value.trim()
    const key = normalizePlantName(name)

    if (key && !result.has(key)) {
      result.set(key, name)
    }
  }

  return [...result.values()]
}

export function resolvePlantNames(
  scientificName: string,
  names: string[] = []
) {
  const catalog = getCatalogPlant(scientificName)
  const scientific = normalizePlantName(scientificName)

  const commonNames = uniquePlantNames([
    ...(catalog ? [catalog.preferred] : []),
    ...(catalog?.alternatives ?? []),
    ...names
  ]).filter(name =>
    normalizePlantName(name) !== scientific
  )

  return {
    commonName: catalog?.preferred ?? commonNames[0] ?? null,
    commonNames
  }
}

export function searchPlantNames(query: string) {
  const term = normalizePlantName(query)

  if (!term) return []

  return plantNamesCatalog.filter(entry =>
    [
      entry.scientificName,
      entry.preferred,
      ...entry.alternatives
    ].some(name =>
      normalizePlantName(name).includes(term)
    )
  )
}