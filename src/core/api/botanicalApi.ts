import {
  getWcvpProfile,
  findTaxonomicProfile,
  resolveTaxonomicNames
} from './wcvpApi'

import { floraValues, getFloraBrasilProfile } from './floraBrasilApi'
import type { BotanicalProfile } from '../types/botanical'
import { resolvePlantNames } from '../botanical/plantNames'
import { getCachedProfile, cacheProfile } from '../database/botanicalCache'

interface GbifMatch {
  usageKey?: number
  matchType?: string
  rank?: string
  kingdom?: string
  phylum?: string
  class?: string
  order?: string
  family?: string
  genus?: string
}

interface VernacularResponse {
  results?: {
    vernacularName: string
    language?: string
    preferred?: boolean
  }[]
}

interface WikidataSearch {
  search?: { id: string }[]
}

interface WikidataEntity {
  labels?: Record<string, { value: string }>
  aliases?: Record<string, { value: string }[]>
  sitelinks?: Record<string, { title: string }>
  claims?: {
    P225?: {
      mainsnak?: {
        datavalue?: { value?: string }
      }
    }[]
  }
}

interface WikidataResponse {
  entities?: Record<string, WikidataEntity>
}

interface WikipediaResponse {
  query?: {
    pages?: {
      title: string
      extract?: string
      fullurl?: string
      missing?: boolean
    }[]
  }
}

const gbif = 'https://api.gbif.org/v1'
const wikidata = 'https://www.wikidata.org/w/api.php'
const wikipedia = 'https://pt.wikipedia.org/w/api.php'

async function request<T>(url: string): Promise<T> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 12000)

  try {
    const response = await fetch(url, {
      signal: controller.signal
    })

    if (!response.ok) {
      throw new Error(`Falha na consulta: ${response.status}`)
    }

    return await response.json() as T
  } finally {
    window.clearTimeout(timeout)
  }
}

function apiUrl(base: string, params: Record<string, string>) {
  return `${base}?${new URLSearchParams(params).toString()}`
}

function normalize(value: string) {
  return value.trim().toLocaleLowerCase('pt-BR')
}


async function getGbifData(name: string) {
  const match = await request<GbifMatch>(
    apiUrl(`${gbif}/species/match`, {
      name,
      kingdom: 'Plantae',
      strict: 'true'
    })
  )

  if (
    !match.usageKey ||
    match.matchType !== 'EXACT' ||
    match.rank !== 'SPECIES'
  ) {
    return null
  }

  const key = match.usageKey

  const [vernacular, occurrences] = await Promise.allSettled([
    request<VernacularResponse>(
      `${gbif}/species/${key}/vernacularNames?limit=100`
    ),
    request<{ count: number }>(
      `${gbif}/occurrence/search?taxonKey=${key}&hasCoordinate=true&limit=0`
    )
  ])

  const names = vernacular.status === 'fulfilled'
    ? (vernacular.value.results ?? [])
        .filter(item => ['por', 'pt', 'pt-br'].includes(
          item.language?.toLowerCase() ?? ''
        ))
        .sort((a, b) => Number(!!b.preferred) - Number(!!a.preferred))
        .map(item => item.vernacularName)
    : []

  return {
    match,
    names,
    occurrenceCount: occurrences.status === 'fulfilled'
      ? occurrences.value.count
      : null
  }
}

async function getWikidataData(name: string) {
  const search = await request<WikidataSearch>(
    apiUrl(wikidata, {
      action: 'wbsearchentities',
      search: name,
      language: 'en',
      type: 'item',
      limit: '8',
      format: 'json',
      origin: '*'
    })
  )

  const ids = search.search?.map(item => item.id) ?? []

  if (!ids.length) return null

  const response = await request<WikidataResponse>(
    apiUrl(wikidata, {
      action: 'wbgetentities',
      ids: ids.join('|'),
      props: 'labels|aliases|claims|sitelinks',
      languages: 'pt|pt-br',
      sitefilter: 'ptwiki',
      format: 'json',
      origin: '*'
    })
  )

  const entry = Object.entries(response.entities ?? {}).find(([, entity]) =>
    entity.claims?.P225?.some(claim =>
      normalize(claim.mainsnak?.datavalue?.value ?? '') === normalize(name)
    )
  )

  if (!entry) return null

  const [id, entity] = entry

  const names = [
    entity.labels?.['pt-br']?.value,
    entity.labels?.pt?.value,
    ...(entity.aliases?.['pt-br'] ?? []).map(item => item.value),
    ...(entity.aliases?.pt ?? []).map(item => item.value)
  ].filter((value): value is string =>
    Boolean(value && normalize(value) !== normalize(name))
  )

  return {
    id,
    names,
    wikipediaTitle: entity.sitelinks?.ptwiki?.title ?? null
  }
}

async function getWikipediaData(title: string) {
  const response = await request<WikipediaResponse>(
    apiUrl(wikipedia, {
      action: 'query',
      prop: 'extracts|info',
      titles: title,
      exintro: '1',
      explaintext: '1',
      exsentences: '4',
      inprop: 'url',
      redirects: '1',
      format: 'json',
      formatversion: '2',
      origin: '*'
    })
  )

  const page = response.query?.pages?.[0]

  if (!page || page.missing) return null

  return {
    description: page.extract?.trim() || null,
    url: page.fullurl ?? null
  }
}

async function getExistingBotanicalProfile(
  scientificName: string
): Promise<BotanicalProfile> {
  const cached = await getCachedProfile(scientificName)

  if (cached) {
    const names = resolvePlantNames(scientificName, [
      ...(cached.commonNames ?? []),
      ...(cached.commonName ? [cached.commonName] : [])
    ])

    const profile = {
      ...cached,
      ...names
    }

    await cacheProfile(profile)

    return profile
  }

  const [gbifResult, wikiResult] = await Promise.allSettled([
    getGbifData(scientificName),
    getWikidataData(scientificName)
  ])

  const gbifData = gbifResult.status === 'fulfilled'
    ? gbifResult.value
    : null

  const wikiData = wikiResult.status === 'fulfilled'
    ? wikiResult.value
    : null

  if (!gbifData && !wikiData) {
    throw new Error('Não foi possível consultar os registros botânicos.')
  }

  const article = wikiData?.wikipediaTitle
    ? await getWikipediaData(wikiData.wikipediaTitle).catch(() => null)
    : null

  const names = resolvePlantNames(scientificName, [
    ...(wikiData?.names ?? []),
    ...(gbifData?.names ?? [])
  ])

  const match = gbifData?.match

  const profile: BotanicalProfile = {
    scientificName,
    commonName: names.commonName,
    commonNames: names.commonNames,
    description: article?.description ?? null,
    kingdom: match?.kingdom ?? null,
    phylum: match?.phylum ?? null,
    className: match?.class ?? null,
    order: match?.order ?? null,
    family: match?.family ?? null,
    genus: match?.genus ?? null,
    gbifKey: match?.usageKey ?? null,
    wikipediaUrl: article?.url ?? null,
    wikidataUrl: wikiData
      ? `https://www.wikidata.org/wiki/${wikiData.id}`
      : null,
    occurrenceCount: gbifData?.occurrenceCount ?? null,
    updatedAt: Date.now()
  }

  if (
    gbifResult.status === 'fulfilled' &&
    wikiResult.status === 'fulfilled' &&
    (!wikiData?.wikipediaTitle || article)
  ) {
    await cacheProfile(profile)
  }

  return profile
}

export async function getBotanicalProfile(
  scientificName: string
): Promise<BotanicalProfile> {
  const taxonomy = await getWcvpProfile(scientificName)
    .catch(() => null)

  const acceptedName =
    taxonomy?.scientificName ?? scientificName

  const [original, brazilian] = await Promise.allSettled([
    getExistingBotanicalProfile(acceptedName)
      .catch(error => {
        if (acceptedName === scientificName) throw error

        return getExistingBotanicalProfile(scientificName)
      }),
    findTaxonomicProfile(
      scientificName,
      getFloraBrasilProfile
    )
  ])

  const flora = brazilian.status === 'fulfilled'
    ? brazilian.value
    : null

  if (original.status === 'fulfilled') {
    const existing = original.value

    return {
      ...existing,
      scientificName: acceptedName,
      ...resolveTaxonomicNames(
        scientificName,
        taxonomy,
        [
          ...floraValues(flora?.commonNames),
          ...existing.commonNames
        ]
      ),
      family: taxonomy?.family ||
        existing.family ||
        flora?.family ||
        null,
      genus: taxonomy?.genus ||
        existing.genus ||
        flora?.genus ||
        null
    }
  }

  if (!flora && !taxonomy) {
    throw original.reason
  }

  return {
    scientificName: acceptedName,
    ...resolveTaxonomicNames(
      scientificName,
      taxonomy,
      floraValues(flora?.commonNames)
    ),
    description: null,
    kingdom: 'Plantae',
    phylum: null,
    className: null,
    order: null,
    family: taxonomy?.family || flora?.family || null,
    genus: taxonomy?.genus || flora?.genus || null,
    gbifKey: null,
    wikipediaUrl: null,
    wikidataUrl: null,
    occurrenceCount: null,
    updatedAt: Date.now()
  }
}