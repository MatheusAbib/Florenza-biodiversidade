import { getBackendBotanicalProfile } from './backendBotanicalApi'
import type {
  FloraBrasilProfile,
  FloraBrasilNameMatch
} from '../types/floraBrasil'

interface SpeciesReference {
  id: string
  letter: string
}

interface LookupManifest {
  profiles: Record<string, string>
  popularLetters: string[]
}

type SpeciesIndex = Record<string, SpeciesReference[]>
type PopularIndex = Record<string, FloraBrasilNameMatch[]>

const base = `${import.meta.env.BASE_URL}data/flora-brasil/`
const cache = new Map<string, Promise<unknown>>()

let manifestPromise: Promise<LookupManifest> | undefined

export const floraBrasilSource =
  'https://ipt.jbrj.gov.br/jbrj/resource?r=lista_especies_flora_brasil'

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function normalizePopular(value: string) {
  return normalize(
    value.replace(/[-\u2010-\u2015]/g, ' ')
  )
}

export function floraValues(value: unknown): string[] {
  const entries = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? [value]
      : []

  return [...new Set(
    entries
      .filter((item): item is string => typeof item === 'string')
      .map(item => item.trim())
      .filter(Boolean)
  )]
}

async function fetchJson<T>(filename: string): Promise<T> {
  const controller = new AbortController()

  const timeout = window.setTimeout(
    () => controller.abort(),
    10000
  )

  try {
    const response = await fetch(
      `${base}${encodeURIComponent(filename)}`,
      { signal: controller.signal }
    )

    if (!response.ok) {
      throw new Error(`Catálogo brasileiro: ${response.status}`)
    }

    return await response.json() as T
  } finally {
    window.clearTimeout(timeout)
  }
}

function getManifest(): Promise<LookupManifest> {
  manifestPromise ??= fetchJson<LookupManifest>(
    'lookup-manifest.json'
  ).catch(error => {
    manifestPromise = undefined
    throw error
  })

  return manifestPromise
}

function readShard<T>(filename: string): Promise<T> {
  const existing = cache.get(filename)

  if (existing) {
    cache.delete(filename)
    cache.set(filename, existing)

    return existing as Promise<T>
  }

  const pending = fetchJson<T>(filename).catch(error => {
    if (cache.get(filename) === pending) {
      cache.delete(filename)
    }

    throw error
  })

  cache.set(filename, pending)

  while (cache.size > 6) {
    const oldest = cache.keys().next().value

    if (oldest === undefined) break

    cache.delete(oldest)
  }

  return pending
}

export async function getFloraBrasilProfile(
  scientificName: string
): Promise<FloraBrasilProfile | null> {
  const backend = await getBackendBotanicalProfile(scientificName)
    .catch(() => null)

  if (backend?.brazil.length === 1) {
    const record = backend.brazil[0]!

    const names = (type: string) =>
      [...new Set(record.names
        .filter(item => item.name_type === type)
        .map(item => item.name))]

    const locations = (type: string) =>
      [...new Set(record.distribution
        .filter(item => item.location_type === type)
        .map(item => item.location_name))]

    const traits = (type: string) =>
      [...new Set(record.traits
        .filter(item => item.trait_type === type)
        .map(item => item.trait_value))]

    const profile: FloraBrasilProfile = {
      id: record.id,
      scientificName: record.scientific_name,
      acceptedName: record.accepted_name ?? record.scientific_name,
      authorship: record.authorship ?? '',
      family: record.family ?? '',
      genus: record.genus ?? '',
      synonyms: names('synonym'),
      commonNames: names('common'),
      origin: traits('origin'),
      endemism: traits('endemism'),
      states: locations('state'),
      domains: locations('domain'),
      lifeForms: traits('life_form'),
      habitats: traits('habitat'),
      vegetationTypes: traits('vegetation_type'),
      sourceUrl: record.source_url ?? ''
    }

    return profile
  }

  const name = normalize(scientificName)
  const letter = name[0]

  if (!letter || !/^[a-z\u00d7]$/.test(letter)) {
    return null
  }

  const manifest = await getManifest()

  const index = await readShard<SpeciesIndex>(
    `index-${letter}.json`
  )

  const references = Object.prototype.hasOwnProperty.call(index, name)
    ? index[name]
    : undefined

  if (!references || references.length !== 1) {
    return null
  }

  const reference = references[0]

  if (!reference) return null

  const filename = manifest.profiles[reference.letter]

  if (!filename) return null

  const records = await readShard<FloraBrasilProfile[]>(filename)

  return records.find(
    record => String(record.id) === String(reference.id)
  ) ?? null
}

export async function searchFloraBrasilNames(
  query: string
): Promise<FloraBrasilNameMatch[]> {
  const term = normalizePopular(query)

  if (term.length < 3) return []

  const letter = term[0]

  if (!letter || !/^[a-z]$/.test(letter)) return []

  const manifest = await getManifest()

  if (!manifest.popularLetters.includes(letter)) {
    return []
  }

  const index = await readShard<PopularIndex>(
    `popular-${letter}.json`
  )

  const entries = Object.entries(index)
    .filter(([name]) => name.startsWith(term))
    .sort(([a], [b]) => {
      if (a === b) return 0
      if (a === term) return -1
      if (b === term) return 1

      return a.localeCompare(b, 'pt-BR')
    })
    .flatMap(([, species]) => species)

  const unique = new Map<string, FloraBrasilNameMatch>()

  for (const entry of entries) {
    if (!unique.has(entry.scientificName)) {
      unique.set(entry.scientificName, entry)
    }

    if (unique.size >= 6) break
  }

  return [...unique.values()]
}