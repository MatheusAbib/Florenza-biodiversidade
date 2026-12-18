import { florenzaRequest } from './florenzaApi'
import {
  getWcvpProfile,
  findTaxonomicProfile,
  resolveTaxonomicNames
} from './wcvpApi'

import { floraValues, getFloraBrasilProfile, searchFloraBrasilNames } from './floraBrasilApi'
import { resolvePlantNames, searchPlantNames, normalizePlantName, getCatalogPlant } from '../botanical/plantNames'
import type {
  AtlasSpecies,
  AtlasStatistics
} from '../types/atlas'

const api = 'https://api.gbif.org/v1'

interface GbifSpecies {
  key: number
  scientificName?: string
  canonicalName?: string
  family?: string
  genus?: string
  taxonomicStatus?: string
  kingdom?: string
  rank?: string
  vernacularName?: string
  vernacularNames?: {
    vernacularName: string
    language?: string
    preferred?: boolean
  }[]
}

interface OccurrenceResponse {
  count: number
  facets?: {
    field: string
    counts: {
      name: string
      count: number
    }[]
  }[]
}

async function request<T>(
  path: string,
  params: Record<string, string> = {},
  signal?: AbortSignal
): Promise<T> {
  const url = new URL(`${api}${path}`)

  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, value)
  })

  const response = await fetch(url, { signal })

  if (!response.ok) {
    throw new Error(`Falha na consulta: ${response.status}`)
  }

  return await response.json() as T
}


function getCommonNames(item: GbifSpecies) {
  const names = (item.vernacularNames ?? [])
    .filter(name =>
      ['por', 'pt', 'pt-br'].includes(
        name.language?.toLowerCase() ?? ''
      )
    )
    .sort((a, b) =>
      Number(Boolean(b.preferred)) -
      Number(Boolean(a.preferred))
    )
    .map(name => name.vernacularName)

  return resolvePlantNames(
    item.canonicalName || item.scientificName || '',
    names
  )
}

function mapSpecies(item: GbifSpecies): AtlasSpecies {
  const names = getCommonNames(item)

  return {
    key: item.key,
    scientificName: item.scientificName || '',
    canonicalName: item.canonicalName || item.scientificName || '',
    commonName: names.commonName,
    commonNames: names.commonNames,
    family: item.family || '',
    genus: item.genus || '',
    status: item.taxonomicStatus || ''
  }
}

async function searchExistingSpecies(
  query: string,
  signal?: AbortSignal
): Promise<AtlasSpecies[]> {
  const [scientific, vernacular] = await Promise.allSettled([
    request<GbifSpecies[]>(
      '/species/suggest',
      {
        q: query,
        kingdomKey: '6',
        rank: 'SPECIES',
        limit: '12'
      },
      signal
    ),
    request<{ results: GbifSpecies[] }>(
      '/species/search',
      {
        q: query,
        qField: 'VERNACULAR',
        kingdomKey: '6',
        rank: 'SPECIES',
        status: 'ACCEPTED',
        datasetKey: 'd7dddbf4-2cf0-4f39-9b2a-bb099caae36c',
        limit: '30'
      },
      signal
    )
  ])

  if (
    scientific.status === 'rejected' &&
    vernacular.status === 'rejected'
  ) {
    throw new Error('Não foi possível consultar as espécies.')
  }

  const term = normalizePlantName(query)

  const scientificResults =
    scientific.status === 'fulfilled'
      ? scientific.value
      : []

  const popularResults =
    vernacular.status === 'fulfilled'
      ? vernacular.value.results
      : []

  const matches = new Map<number, AtlasSpecies>()

  for (const item of scientificResults) {
    if (
      !item.key ||
      !item.scientificName ||
      (item.kingdom && item.kingdom !== 'Plantae')
    ) continue

    matches.set(item.key, mapSpecies(item))
  }

  for (const item of popularResults) {
    if (
      !item.key ||
      !item.scientificName ||
      item.kingdom !== 'Plantae'
    ) continue

    const names = getCommonNames(item)

    if (!names.commonNames.some(name =>
      normalizePlantName(name).includes(normalizePlantName(query))
    )) continue

    matches.set(item.key, mapSpecies(item))
  }

  const brazilianNames = await searchFloraBrasilNames(query)
    .catch(() => [])

  const taxonomy = await getWcvpProfile(query)
    .catch(() => null)

  const allCatalogMatches = [
    ...(taxonomy ? [{
      scientificName: taxonomy.scientificName,
      commonName: resolveTaxonomicNames(
        query,
        taxonomy
      ).commonName ?? ''
    }] : []),
    ...searchPlantNames(query).map(entry => ({
      scientificName: entry.scientificName,
      commonName: entry.preferred
    })),
    ...brazilianNames
  ]

  const catalogMatches = [...new Map(
    allCatalogMatches.map(entry => [
      normalizePlantName(entry.scientificName),
      entry
    ])
  ).values()].slice(0, 12)

  const catalogResults = await Promise.allSettled(
    catalogMatches.map(async entry => {
      const match = await request<{
        usageKey?: number
        matchType?: string
        rank?: string
        kingdom?: string
      }>('/species/match', {
        name: entry.scientificName,
        kingdom: 'Plantae',
        strict: 'true'
      }, signal)

      if (
        !match.usageKey ||
        match.matchType !== 'EXACT' ||
        match.rank !== 'SPECIES' ||
        match.kingdom !== 'Plantae'
      ) return null

      const result = await getExistingAtlasSpecies(match.usageKey, signal)

      return {
        ...result,
        ...resolvePlantNames(result.canonicalName, [
          ...(result.commonNames ?? []),
          entry.commonName
        ])
      }
    })
  )

  for (const result of catalogResults) {
    if (result.status === 'fulfilled' && result.value && result.value.key !== null) {
      matches.set(result.value.key, result.value)
    }
  }

  return [...matches.values()]
    .sort((a, b) => {
      const score = (item: AtlasSpecies) => {
        const scientific = normalizePlantName(item.canonicalName)
        const popular = normalizePlantName(item.commonName ?? '')
        const alternatives = (item.commonNames ?? []).map(normalizePlantName)

        if (popular === term) return 0
        if (
          scientific === term ||
          (
            taxonomy &&
            scientific === normalizePlantName(
              taxonomy.scientificName
            )
          )
        ) return 1
        if (alternatives.includes(term)) return 2
        if (popular.startsWith(term)) return 3
        if (scientific.startsWith(term)) return 4
        if (alternatives.some(name => name.startsWith(term))) return 5
        if (popular.includes(term)) return 6
        if (scientific.includes(term)) return 7
        if (alternatives.some(name => name.includes(term))) return 8

        return 9
      }

      return score(a) - score(b)
    })
    .slice(0, 12)
}


async function getExistingAtlasSpecies(
  key: number,
  signal?: AbortSignal
): Promise<AtlasSpecies> {
  const response = await request<GbifSpecies>(
    `/species/${key}`,
    {},
    signal
  )

  if (
    response.kingdom !== 'Plantae' ||
    response.rank !== 'SPECIES'
  ) {
    throw new Error('O registro não corresponde a uma espécie vegetal.')
  }

  const names = await request<{
    results: NonNullable<GbifSpecies['vernacularNames']>
  }>(
    `/species/${key}/vernacularNames`,
    { limit: '100' },
    signal
  ).catch(() => null)

  return mapSpecies({
    ...response,
    vernacularNames: names?.results ?? []
  })
}

export async function getAtlasStatistics(
  key: number,
  signal?: AbortSignal
): Promise<AtlasStatistics> {
  const response = await request<OccurrenceResponse>(
    '/occurrence/search',
    {
      taxonKey: String(key),
      hasCoordinate: 'true',
      hasGeospatialIssue: 'false',
      limit: '0',
      facet: 'country',
      facetLimit: '300'
    },
    signal
  )

  const countries = response.facets?.find(
    item => item.field.toLowerCase() === 'country'
  )

  const regionNames = new Intl.DisplayNames(
    ['pt-BR'],
    { type: 'region' }
  )

  const countryDistribution = (countries?.counts ?? [])
    .filter(item =>
      /^[A-Z]{2}$/.test(item.name) && item.count > 0
    )
    .map(item => ({
      code: item.name,
      name: regionNames.of(item.name) || item.name,
      occurrences: item.count
    }))
    .sort((a, b) =>
      b.occurrences - a.occurrences ||
      a.name.localeCompare(b.name, 'pt-BR')
    )

  return {
    occurrences: response.count,
    countries: countries ? countryDistribution.length : null,
    countryDistribution
  }
}

export function getOccurrenceTiles(key: number) {
  const params = new URLSearchParams({
    taxonKey: String(key),
    srs: 'EPSG:3857',
    style: 'green.point',
    hasGeospatialIssue: 'false'
  })

  return `https://api.gbif.org/v2/map/occurrence/density/{z}/{x}/{y}@1x.png?${params}`
}

export async function getAtlasSpecies(
  key: number,
  signal?: AbortSignal
): Promise<AtlasSpecies> {
  const species = await getExistingAtlasSpecies(
    key,
    signal
  )

  const [taxonomy, flora] = await Promise.all([
    getWcvpProfile(species.canonicalName)
      .catch(() => null),
    findTaxonomicProfile(
      species.canonicalName,
      getFloraBrasilProfile
    ).catch(() => null)
  ])

  return {
    ...species,
    ...resolveTaxonomicNames(
      species.canonicalName,
      taxonomy,
      [
        ...floraValues(flora?.commonNames),
        ...(species.commonNames ?? [])
      ]
    )
  }
}

interface TaxonRow {
  id: string
  scientific_name: string
  family: string | null
  genus: string | null
  taxon_status: string
  taxon_rank: string
  accepted_id: string | null
}

interface CommonNameRow {
  common_name: string
  scientific_name: string
  taxon_id: string | null
}

export async function getAtlasTaxon(id: string, signal?: AbortSignal): Promise<AtlasSpecies> {
  let taxon = await florenzaRequest<TaxonRow>(`/botany/species/${encodeURIComponent(id)}`, {}, signal)
  if (taxon.taxon_status === 'Synonym' && taxon.accepted_id) {
    taxon = await florenzaRequest<TaxonRow>(`/botany/species/${encodeURIComponent(taxon.accepted_id)}`, {}, signal)
  }
  if (taxon.taxon_status !== 'Accepted' || taxon.taxon_rank !== 'Species') {
    throw new Error('Identidade taxonômica não confirmada.')
  }
  const name = taxon.scientific_name
  const match = await request<{
    usageKey?: number
    acceptedUsageKey?: number
    matchType?: string
    rank?: string
    kingdom?: string
  }>('/species/match', { name, kingdom: 'Plantae', strict: 'true' }, signal).catch(() => null)
  const key = match?.matchType === 'EXACT' && match.rank === 'SPECIES' && match.kingdom === 'Plantae'
    ? match.acceptedUsageKey ?? match.usageKey ?? null : null
  const gbif = key ? await getExistingAtlasSpecies(key, signal).catch(() => null) : null
  const flora = await getFloraBrasilProfile(name).catch(() => null)
  return {
    key,
    wcvpId: String(taxon.id),
    scientificName: name,
    canonicalName: name,
    family: taxon.family ?? '',
    genus: taxon.genus ?? '',
    status: taxon.taxon_status,
    ...resolvePlantNames(name, [...floraValues(flora?.commonNames), ...(gbif?.commonNames ?? [])])
  }
}

export async function searchSpecies(query: string, signal?: AbortSignal): Promise<AtlasSpecies[]> {
  const [scientific, popular, existing] = await Promise.allSettled([
    florenzaRequest<{ items: TaxonRow[] }>('/botany/search', { q: query, limit: '30' }, signal),
    florenzaRequest<{ items: CommonNameRow[] }>('/botany/common-names', { q: query, limit: '30' }, signal),
    searchExistingSpecies(query, signal)
  ])
  if (signal?.aborted) throw new DOMException('Consulta cancelada', 'AbortError')
  if (scientific.status === 'rejected' && popular.status === 'rejected' && existing.status === 'rejected') {
    throw new Error('Não foi possível consultar as espécies.')
  }
  const rows = scientific.status === 'fulfilled' ? scientific.value.items : []
  const names = popular.status === 'fulfilled' ? popular.value.items : []
  const catalogIds = await Promise.all(searchPlantNames(query).map(async entry => (await getWcvpProfile(entry.scientificName).catch(() => null))?.id))
  const ids = [...new Set([
    ...catalogIds,
    ...names.map(item => item.taxon_id),
    ...rows.map(item => item.taxon_status === 'Synonym' ? item.accepted_id : item.id)
  ].filter((id): id is string => Boolean(id)).map(String))].slice(0, 12)
  const results = await Promise.allSettled(ids.map(id => getAtlasTaxon(id, signal)))
  const merged = new Map<string, AtlasSpecies>()
  for (const result of results) {
    if (result.status !== 'fulfilled') continue
    const item = result.value
    const aliases = names.filter(row => String(row.taxon_id) === item.wcvpId).map(row => row.common_name)
    merged.set(`wcvp:${item.wcvpId}`, {
      ...item,
      ...resolvePlantNames(item.canonicalName, [...(item.commonNames ?? []), ...aliases])
    })
  }
  if (existing.status === 'fulfilled') {
    const external = await Promise.allSettled(existing.value.map(async item => {
      const taxonomy = await getWcvpProfile(item.canonicalName).catch(() => null)
      if (taxonomy) return getAtlasTaxon(String(taxonomy.id), signal)
      return getAtlasSpecies(item.key!, signal)
    }))
    for (const result of external) {
      if (result.status !== 'fulfilled') continue
      const item = result.value
      const key = item.wcvpId ? `wcvp:${item.wcvpId}` : `gbif:${item.key}`
      const previous = merged.get(key)
      if (!previous) merged.set(key, item)
      else merged.set(key, { ...previous, key: previous.key ?? item.key,
        ...resolvePlantNames(previous.canonicalName, [...(previous.commonNames ?? []), ...(item.commonNames ?? [])]) })
    }
  }
  if (signal?.aborted) throw new DOMException('Consulta cancelada', 'AbortError')
  const term = normalizePlantName(query)
  const score = (item: AtlasSpecies) => {
    const preferred = normalizePlantName(item.commonName ?? '')
    const scientific = normalizePlantName(item.canonicalName)
    const aliases = (item.commonNames ?? []).map(normalizePlantName)
    if (scientific === term) return 0
    if (normalizePlantName(getCatalogPlant(item.canonicalName)?.preferred ?? '') === term) return 1
    if (preferred === term) return 2
    if (aliases.includes(term)) return 3
    if (preferred.startsWith(term)) return 4
    if (scientific.startsWith(term)) return 5
    if (aliases.some(name => name.startsWith(term))) return 6
    return 7
  }
  return [...merged.values()].sort((a, b) => score(a) - score(b) || a.canonicalName.localeCompare(b.canonicalName)).slice(0, 12)
}
