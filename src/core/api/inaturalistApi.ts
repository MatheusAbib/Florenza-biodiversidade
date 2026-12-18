import type { BotanicalReference } from '../types/inaturalist'
import { getFloraBrasilProfile } from './floraBrasilApi'

interface Taxon {
  id: number
  name: string
  rank: string
  is_active: boolean
  iconic_taxon_name?: string
  ancestor_ids?: number[]
}

interface Photo {
  id: number
  url?: string
  license_code?: string
  attribution?: string
}

interface Observation {
  id: number
  quality_grade: string
  taxon?: Taxon
  photos?: Photo[]
}

interface ApiResponse<T> {
  results: T[]
}

interface CacheEntry {
  expires: number
  request: Promise<BotanicalReference[]>
}

const api = 'https://api.inaturalist.org/v1'

const allowedLicenses = new Set([
  'cc0',
  'cc-by',
  'cc-by-sa'
])

const cache = new Map<string, CacheEntry>()

function normalize(value: string) {
  return value
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

async function request<T>(
  endpoint: string,
  params: Record<string, string>
): Promise<T> {
  const controller = new AbortController()

  const timeout = window.setTimeout(
    () => controller.abort(),
    12000
  )

  try {
    const url = new URL(`${api}${endpoint}`)

    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value)
    }

    const response = await fetch(url, {
      signal: controller.signal
    })

    if (response.status === 429) {
      throw new Error(
        'Limite de consultas atingido. Tente novamente em instantes.'
      )
    }

    if (!response.ok) {
      throw new Error('Não foi possível consultar o iNaturalist.')
    }

    return await response.json() as T
  } finally {
    window.clearTimeout(timeout)
  }
}

async function findTaxon(scientificName: string): Promise<Taxon | null> {
  const response = await request<ApiResponse<Taxon>>(
    '/taxa',
    {
      q: scientificName,
      rank: 'species',
      is_active: 'true',
      per_page: '30'
    }
  )

  const exact = response.results.filter(taxon =>
    normalize(taxon.name) === normalize(scientificName) &&
    taxon.rank === 'species' &&
    taxon.is_active &&
    (
      taxon.iconic_taxon_name === 'Plantae' ||
      taxon.ancestor_ids?.includes(47126)
    )
  )

  return exact.length === 1 ? exact[0] ?? null : null
}

function photoReference(
  photo: Photo,
  observation: Observation,
  taxon: Taxon
): BotanicalReference | null {
  const license = photo.license_code?.toLowerCase()

  if (
    !license ||
    !allowedLicenses.has(license) ||
    !photo.url ||
    !photo.attribution
  ) {
    return null
  }

  let url: URL

  try {
    url = new URL(photo.url)
  } catch {
    return null
  }

  if (url.protocol !== 'https:') return null

  const thumbnailUrl = url.href

  url.pathname = url.pathname.replace(
    /\/square(?=\.)/,
    '/medium'
  )

  return {
    id: photo.id,
    scientificName: taxon.name,
    imageUrl: url.href,
    thumbnailUrl,
    attribution: photo.attribution,
    license: license.toUpperCase(),
    photoUrl: `https://www.inaturalist.org/photos/${photo.id}`,
    observationUrl: `https://www.inaturalist.org/observations/${observation.id}`
  }
}

async function loadReferences(
  scientificName: string
): Promise<BotanicalReference[]> {
  let taxon = await findTaxon(scientificName)

  if (!taxon) {
    const flora = await getFloraBrasilProfile(scientificName)
      .catch(() => null)

    if (
      flora &&
      normalize(flora.scientificName) !== normalize(scientificName)
    ) {
      taxon = await findTaxon(flora.scientificName)
    }
  }

  if (!taxon) return []

  const response = await request<ApiResponse<Observation>>(
    '/observations',
    {
      taxon_id: String(taxon.id),
      quality_grade: 'research',
      photos: 'true',
      photo_license: 'cc0,cc-by,cc-by-sa',
      per_page: '30',
      order_by: 'created_at',
      order: 'desc'
    }
  )

  const references: BotanicalReference[] = []
  const ids = new Set<number>()

  for (const observation of response.results) {
    if (
      observation.quality_grade !== 'research' ||
      observation.taxon?.id !== taxon.id
    ) {
      continue
    }

    for (const photo of observation.photos ?? []) {
      if (ids.has(photo.id)) continue

      const reference = photoReference(
        photo,
        observation,
        taxon
      )

      if (!reference) continue

      ids.add(reference.id)
      references.push(reference)

      break
    }

    if (references.length >= 8) break
  }

  return references
}

export function getBotanicalReferences(
  scientificName: string
): Promise<BotanicalReference[]> {
  const key = normalize(scientificName)

  const existing = cache.get(key)

  if (existing && existing.expires > Date.now()) {
    return existing.request
  }

  cache.delete(key)

  const pending = loadReferences(scientificName).catch(error => {
    cache.delete(key)
    throw error
  })

  cache.set(key, {
    expires: Date.now() + 15 * 60 * 1000,
    request: pending
  })

  while (cache.size > 24) {
    const oldest = cache.keys().next().value

    if (oldest === undefined) break

    cache.delete(oldest)
  }

  return pending
}

export async function resolveInaturalistTaxon(
  scientificName: string
): Promise<Taxon | null> {
  const exact = await findTaxon(scientificName)

  if (exact) return exact

  const flora = await getFloraBrasilProfile(scientificName)
    .catch(() => null)

  if (
    flora &&
    normalize(flora.scientificName) !== normalize(scientificName)
  ) {
    return findTaxon(flora.scientificName)
  }

  return null
}

export { request as requestInaturalist }