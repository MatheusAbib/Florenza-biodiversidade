import { florenzaRequest } from './florenzaApi'

export interface TaxonMatch {
  id: string
  scientific_name: string
  authors: string | null
  family: string | null
  genus: string | null
  taxon_rank: string
  taxon_status: string
  accepted_id: string | null
}

export interface BackendTaxon extends TaxonMatch {
  source_id: string
  parent_id: string | null
  ipni_id: string | null
  powo_id: string | null
  life_form: string | null
  climate: string | null
  geographic_area: string | null
}

export interface PaginatedResult<T> {
  items: T[]
  limit: number
  offset: number
  hasMore: boolean
}

export interface BackendSourceProfile {
  sourceId: string
  matchedName: string
  matchType: string
  profile: Record<string, unknown>
  original: unknown
}

export interface BackendToxicity {
  composition_summary?: string | null
  source_id: string
  external_id: string
  taxon_id: string
  scientific_name: string
  common_name: string | null
  human_toxicity: string | null
  animal_toxicity: string | null
  cat_toxicity: string | null
  dog_toxicity: string | null
  severity: string | null
  evidence: string | null
  toxic_parts: string | null
  source_url: string | null
}

export interface BackendBrazilianProfile {
  id: string
  taxon_id: string | null
  scientific_name: string
  accepted_name: string
  authorship: string
  family: string
  genus: string
  source_url: string
  names: {
    name: string
    name_type: string
  }[]
  distribution: {
    location_type: string
    location_name: string
  }[]
  traits: {
    trait_type: string
    trait_value: string
  }[]
}

export interface BackendDistribution {
  continent_code: string | null
  continent: string | null
  region_code: string | null
  region: string | null
  area_code: string | null
  area: string | null
  introduced: string | null
  extinct: string | null
  location_doubtful: string | null
}

export interface BackendUsdaExpanded {
  taxonId: string
  scientificName: string
  datasetVersion: string
  normalizationVersion: string
  sourceId: string
  source: string
  sourceUrl: string
  datasetUrl: string
  traits: Record<string, (string | number)[]>
}

export interface BackendBotanicalProfile {
  requestedTaxonId: string
  taxon: BackendTaxon
  synonyms: PaginatedResult<TaxonMatch>
  distribution: {
    total: number
    items: BackendDistribution[]
  }
  toxicity: {
    items: BackendToxicity[]
    absenceMeansSafe: false
  }
  brazil: BackendBrazilianProfile[]
  care: BackendSourceProfile | null
  environment: BackendSourceProfile | null
  traits: BackendSourceProfile | null
  usdaExpanded?: BackendUsdaExpanded | null
  availability: Record<string, boolean>
}

const identities = new Map<
  string,
  Promise<string | null>
>()

const profiles = new Map<
  string,
  {
    expiresAt: number
    pending: Promise<BackendBotanicalProfile>
  }
>()

function normalize(value: string): string {
  return value
    .normalize('NFKC')
    .replace(/\s*\u00d7\s*/gu, ' \u00d7 ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function searchBackendTaxa(
  query: string,
  limit = 20,
  offset = 0,
  signal?: AbortSignal
) {
  return florenzaRequest<PaginatedResult<TaxonMatch>>(
    '/botany/search',
    { q: query, limit, offset },
    signal
  )
}

async function resolveIdentity(
  scientificName: string
): Promise<string | null> {
  const key = normalize(scientificName)

  if (!key.includes(' ')) return null

  const identifiers = new Set<string>()
  let offset = 0

  while (offset <= 10000) {
    const result = await searchBackendTaxa(
      scientificName.trim(),
      100,
      offset
    )

    for (const item of result.items) {
      if (
        normalize(item.scientific_name) !== key ||
        item.taxon_rank !== 'Species'
      ) continue

      const id = item.taxon_status === 'Accepted'
        ? item.id
        : item.accepted_id

      if (id) identifiers.add(id)
    }

    if (identifiers.size > 1) return null

    if (!result.hasMore) {
      return identifiers.size === 1
        ? [...identifiers][0] ?? null
        : null
    }

    offset += 100
  }

  return null
}

export function resolveBackendTaxon(
  scientificName: string
): Promise<string | null> {
  const key = normalize(scientificName)

  let pending = identities.get(key)

  if (!pending) {
    pending = resolveIdentity(scientificName)
      .then(id => {
        if (!id) identities.delete(key)
        return id
      })
      .catch(error => {
        identities.delete(key)
        throw error
      })

    identities.set(key, pending)
  }

  return pending
}

export function getBackendProfileById(
  taxonId: string
): Promise<BackendBotanicalProfile> {
  const existing = profiles.get(taxonId)

  if (existing && existing.expiresAt > Date.now()) {
    return existing.pending
  }

  const pending = florenzaRequest<BackendBotanicalProfile>(
    `/botany/species/${encodeURIComponent(taxonId)}/profile`
  ).catch(error => {
    profiles.delete(taxonId)
    throw error
  })

  profiles.set(taxonId, {
    expiresAt: Date.now() + 300000,
    pending
  })

  return pending
}

export async function getBackendBotanicalProfile(
  scientificName: string
): Promise<BackendBotanicalProfile | null> {
  const id = await resolveBackendTaxon(scientificName)

  if (!id) return null

  const profile = await getBackendProfileById(id)

  if (
    profile.taxon.taxon_status !== 'Accepted' ||
    profile.taxon.taxon_rank !== 'Species'
  ) return null

  return profile
}