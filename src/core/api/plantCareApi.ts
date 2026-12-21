import { florenzaRequest } from './florenzaApi'
import { getEnvironmentalProfile, getRelatedEnvironmentalProfiles } from './environmentalApi'
import { getBackendBotanicalProfile, resolveBackendTaxon, type BackendSourceProfile } from './backendBotanicalApi'
import { findTaxonomicProfile } from './wcvpApi'
import type {
  CareAttribute,
  PlantCareProfile,
} from '../types/plantCare'

interface PlantfolioEntry {
  id: string
  typeName: string
  commonExamples: string
  lightPreference?: string
  humidityPreference?: string
  temperaturePreference?: number[]
  plantToxicity?: string
  soilPhPreference?: string
  drainagePreference?: string
  wateringMethod?: string
  growthRate?: string
  propagationMethods?: string[]
  springInterval?: number
  summerInterval?: number
  fallInterval?: number
  winterInterval?: number
}

const translations: Record<string, string> = {
  fullSun: 'Sol pleno',
  outdoorFullSun: 'Sol pleno ao ar livre',
  outdoorPartialSun: 'Sol parcial ao ar livre',
  strongDirect: 'Luz direta intensa',
  partialSun: 'Sol parcial',
  partialShade: 'Meia-sombra',
  fullShade: 'Sombra',
  directSun: 'Luz solar direta',
  brightIndirect: 'Luz indireta intensa',
  mediumIndirect: 'Luz indireta moderada',
  lowIndirect: 'Luz indireta suave',
  low: 'Baixa',
  medium: 'Moderada',
  high: 'Alta',
  veryHigh: 'Muito alta',
  neutral: 'Neutro',
  acidic: 'Ácido',
  slightlyAcidic: 'Levemente ácido',
  alkaline: 'Alcalino',
  slightlyAlkaline: 'Levemente alcalino',
  wellDraining: 'Boa drenagem',
  moderateDrainage: 'Drenagem moderada',
  moistureRetentive: 'Retenção de umidade',
  poorDrainage: 'Baixa drenagem',
  topWatering: 'Rega pela superfície',
  immersion: 'Rega por imersão',
  bottomWatering: 'Rega por absorção',
  misting: 'Pulverização',
  slow: 'Lento',
  moderate: 'Moderado',
  fast: 'Rápido',
  veryFast: 'Muito rápido',
  stemCuttings: 'Estaquia de caule',
  leafCuttings: 'Estaquia de folhas',
  rootCuttings: 'Estaquia de raízes',
  division: 'Divisão de touceiras',
  seeds: 'Sementes',
  seed: 'Sementes',
  airLayering: 'Alporquia',
  layering: 'Mergulhia',
  offsets: 'Separação de brotos',
  grafting: 'Enxertia',
  spores: 'Esporos',
  rhizomes: 'Rizomas',
  bulbs: 'Bulbos',
  tubers: 'Tubérculos',
  toxic: 'Tóxica',
  mildlyToxic: 'Levemente tóxica',
  highlyToxic: 'Altamente tóxica',
}

const preferredEntries: Record<string, string> = {
  'helianthus annuus': 'sunflower',
  'monstera deliciosa': 'swiss-cheese-plant',
  'zamioculcas zamiifolia': 'zz-plant',
  'aloe vera': 'aloe-vera',
  'anethum graveolens': 'dill',
  'anthurium andraeanum': 'anthurium-flamingo',
  'begonia × semperflorens-cultorum': 'begonia-wax',
  'capsicum annuum': 'peppers',
  'coffea arabica': 'coffee-arabica',
  'coriandrum sativum': 'cilantro',
  'cucumis sativus': 'cucumbers',
  'cycas revoluta': 'cycas-revoluta',
  'cyperus papyrus': 'papyrus',
  'dracaena sanderiana': 'lucky-bamboo',
  'epipremnum aureum': 'pothos',
  'euphorbia trigona': 'euphorbia-trigona',
  'guzmania lingulata': 'bromeliad-guzmania',
  'hoya carnosa': 'hoya-carnosa',
  'ipomoea batatas': 'sweet-potatoes',
  'lactuca sativa': 'lettuce',
  'malus domestica': 'apples',
  'nephrolepis exaltata': 'boston-ferns',
  'ocimum basilicum': 'basil',
  'oxalis triangularis': 'oxalis-triangularis',
  'sansevieria cylindrica': 'sansevieria-cylindrica',
  'dracaena angolensis': 'sansevieria-cylindrica',
  'sansevieria trifasciata': 'snake-plants',
  'dracaena trifasciata': 'snake-plants',
  'sesamum indicum': 'sesame',
  'solanum lycopersicum': 'tomatoes',
  'solanum melongena': 'eggplant',
  'zea mays': 'corn',
}

let catalogPromise: Promise<PlantfolioEntry[]> | null = null

function loadCatalog(): Promise<PlantfolioEntry[]> {
  if (!catalogPromise) {
    catalogPromise = fetch(
      `${import.meta.env.BASE_URL}data/plantfolio.json`,
    )
      .then(response => {
        if (!response.ok) {
          throw new Error('Não foi possível consultar a base de cultivo.')
        }

        return response.json() as Promise<PlantfolioEntry[]>
      })
      .catch(error => {
        catalogPromise = null
        throw error
      })
  }

  return catalogPromise
}

function normalize(value: string): string {
  return value.normalize('NFKC').trim().toLowerCase()
}

function translate(value?: string): string | null {
  return value ? translations[value] ?? null : null
}

function findEntry(
  catalog: PlantfolioEntry[],
  scientificName: string,
): PlantfolioEntry | null {
  const name = normalize(scientificName)
  const preferredId = preferredEntries[name]

  if (preferredId) {
    const preferred = catalog.find(entry => entry.id === preferredId)

    if (preferred) return preferred
  }

  const matches = catalog.filter(entry => {
    const examples = normalize(entry.commonExamples ?? '')
    const primaryName = examples.split('(')[0]?.trim()

    return primaryName === name ||
      normalize(entry.typeName ?? '') === name
  })

  if (matches.length !== 1) return null

  return matches[0] ?? null
}

async function getExistingPlantCare(
  scientificName: string,
): Promise<PlantCareProfile | null> {
  const backend = await getBackendBotanicalProfile(scientificName)
    .catch(() => null)

  let entry = backend?.care?.original as PlantfolioEntry | null | undefined

  if (backend && !entry) return null

  if (!entry || typeof entry.id !== 'string') {
    const catalog = await loadCatalog()
    entry = findEntry(catalog, scientificName)
  }

  if (!entry) return null

  return entryProfile(entry, scientificName)
}

function entryProfile(entry: PlantfolioEntry, scientificName: string): PlantCareProfile | null {
  const attributes: CareAttribute[] = []

  function add(
    key: string,
    label: string,
    value: string | null,
    detail?: string,
  ) {
    if (!value) return

    attributes.push({ key, label, value, detail: detail ?? "Dados da espécie · Plantfolio" })
  }

  add('light', 'Luminosidade', translate(entry.lightPreference))

  add('humidity', 'Umidade', translate(entry.humidityPreference))

  const temperature = entry.temperaturePreference

  if (
    temperature?.length === 2 &&
    temperature.every(Number.isFinite) &&
    temperature[0]! <= temperature[1]!
  ) {
    add(
      'temperature',
      'Temperatura',
      `${temperature[0]}–${temperature[1]} °C`,
    )
  }

  add(
    'watering',
    'Método de rega',
    translate(entry.wateringMethod),
  )

  add('drainage', 'Drenagem', translate(entry.drainagePreference))
  add('ph', 'pH do solo', translate(entry.soilPhPreference))
  add('growth', 'Crescimento', translate(entry.growthRate))

  const propagation = (entry.propagationMethods ?? [])
    .map(translate)
    .filter((value): value is string => Boolean(value))

  add(
    'propagation',
    'Propagação',
    propagation.length ? propagation.join(', ') : null,
  )

  add(
    'toxicity',
    'Toxicidade',
    translate(entry.plantToxicity),
    'Informação complementar. Não confirma segurança para consumo.',
  )

  if (!attributes.length) return null

  return {
    scientificName,
    attributes,
    source: 'Plantfolio',
    sourceUrl: 'https://github.com/Luminoid/plantfolio-common-plants',
    license: 'CC BY-NC-SA 4.0',
    updatedAt: Date.now(),
  }
}
type Related = { scientificName: string; care: BackendSourceProfile | null; environment: BackendSourceProfile | null }

export async function getPlantCare(scientificName: string): Promise<PlantCareProfile | null> {
  const [specific, environment, backend] = await Promise.all([
    findTaxonomicProfile(scientificName, getExistingPlantCare, p => p.attributes.length > 0).catch(() => null),
    getEnvironmentalProfile(scientificName).catch(() => null),
    getBackendBotanicalProfile(scientificName).catch(() => null)
  ])
  const attributes: CareAttribute[] = [...(specific?.attributes ?? [])]
  const add = (key: string, label: string, value: string | null, detail: string) => {
    if (value && !attributes.some(a => a.key === key)) attributes.push({ key, label, value, detail })
  }
  const range = (r: { min: number; max: number } | null, unit = '') => r ? `${r.min}–${r.max}${unit}` : null
  if (environment) {
    const detail = 'Dados ambientais da espécie · FAO EcoCrop'
    add('light', 'Luminosidade', environment.light, detail)
    add('drainage', 'Drenagem', environment.drainage, detail)
    add('temperature', 'Temperatura', range(environment.optimalTemperature, ' °C'), detail)
    add('ph', 'pH do solo', range(environment.optimalPh), detail)
    add('soil', 'Textura do solo', environment.soilTexture, detail)
    add('fertility', 'Fertilidade do solo', environment.fertility, detail)
  }
  add('climate', 'Clima de ocorrência', backend?.taxon.climate || null, 'WCVP · distribuição natural, não recomendação de cultivo')
  const keys = ['light', 'humidity', 'temperature', 'watering', 'drainage', 'ph', 'propagation']
  if (keys.some(key => !attributes.some(a => a.key === key))) {
    const id = await resolveBackendTaxon(scientificName).catch(() => null)
    const context = id ? await florenzaRequest<{ genus: string; related: Related[]; limited?: boolean }>(`/botany/species/${encodeURIComponent(id)}/cultivation-context`).catch(() => null) : null
    if (context && !context.limited) {
      const profiles = context.related.flatMap(row => {
        const entry = row.care?.original as PlantfolioEntry | undefined
        const p = entry && typeof entry.id === 'string' ? entryProfile(entry, row.scientificName) : null
        return p && entry ? [{ id: entry.id, name: row.scientificName, attributes: p.attributes }] : []
      })
      for (const key of keys) {
        const evidence = profiles.flatMap(p => p.attributes.filter(a => a.key === key).map(a => ({ ...a, id: p.id, name: p.name })))
        const distinct = new Map(evidence.map(e => [e.id, e]))
        const rows = [...distinct.values()]
        const first = rows[0]
        if (first && rows.length >= 2 && rows.every(r => r.value === first.value)) {
          add(key, first.label, first.value, `Orientação por gênero ${context.genus} · Plantfolio · ${rows.map(r => r.name).join(', ')}. Pode variar entre espécies.`)
        }
      }
    }
  }
  if (keys.some(key => !attributes.some(a => a.key === key))) {
    const related = await getRelatedEnvironmentalProfiles(scientificName).catch(() => [])
    const distinct = [...new Map(related.map(p => [p.scientificName, p])).values()]
    for (const [key, label, field] of [['light', 'Luminosidade', 'light'], ['drainage', 'Drenagem', 'drainage'], ['soil', 'Textura do solo', 'soilTexture'], ['fertility', 'Fertilidade do solo', 'fertility']] as const) {
      const rows = distinct.filter(p => p[field])
      const first = rows[0]?.[field]
      if (first && rows.length >= 2 && rows.every(p => p[field] === first)) {
        add(key, label, first, `Referência comparativa · FAO EcoCrop · ${rows.map(p => p.scientificName).join(', ')}. Não é recomendação específica.`)
      }
    }
  }
  if (!attributes.length) return null
  return { scientificName, attributes, source: 'Plantfolio / FAO EcoCrop / WCVP', sourceUrl: 'https://github.com/Luminoid/plantfolio-common-plants', license: 'Plantfolio: CC BY-NC-SA 4.0', updatedAt: Date.now() }
}
