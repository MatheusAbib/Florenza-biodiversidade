import { getBackendBotanicalProfile } from './backendBotanicalApi'
import { resolvePlantNames } from '../botanical/plantNames'

export interface WcvpProfile {
  id: string
  scientificName: string
  authors: string | null
  family: string | null
  genus: string | null
  powoId: string | null
  lifeForm: string | null
  climate: string | null
  geographicArea: string | null
  synonyms: string[]
}

export type WcvpModelMap = Record<string, {
  id: string
  name: string
  family: string | null
}>

const base = `${import.meta.env.BASE_URL}data/wcvp/`

const cache = new Map<string, Promise<unknown>>()

export function taxonomicKey(value: string): string {
  return value
    .normalize('NFKC')
    .replace(/\s*×\s*/gu, ' × ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

async function readJson<T>(file: string): Promise<T> {
  let pending = cache.get(file)

  if (!pending) {
    const controller = new AbortController()

    const timeout = setTimeout(
      () => controller.abort(),
      8000
    )

    pending = fetch(`${base}${file}`, {
      signal: controller.signal
    })
      .then(response => {
        if (!response.ok) {
          throw new Error(
            'Índice taxonômico indisponível.'
          )
        }

        return response.json()
      })
      .catch(error => {
        cache.delete(file)
        throw error
      })
      .finally(() => clearTimeout(timeout))

    cache.set(file, pending)
  }

  return await pending as T
}

export function loadWcvpModelMap(): Promise<WcvpModelMap> {
  return readJson<WcvpModelMap>('model-map.json')
}

async function getLocalWcvpProfile(
  scientificName: string
): Promise<WcvpProfile | null> {
  const key = taxonomicKey(scientificName)

  if (!key.includes(' ')) return null

  const first = key[0] ?? ''

  const bucket = /^[a-z]$/.test(first)
    ? first
    : 'other'

  const aliases = await readJson<Record<string, string>>(
    `aliases/${bucket}.json`
  )

  const id = aliases[key]

  if (!id || !/^\d+$/.test(id)) {
    return null
  }

  const taxonBucket = String(
    Number(id) % 32
  ).padStart(2, '0')

  const profiles = await readJson<Record<string, WcvpProfile>>(
    `taxa/${taxonBucket}.json`
  )

  return profiles[id] ?? null
}

export function taxonomicCandidates(
  scientificName: string,
  profile: WcvpProfile | null
): string[] {
  const candidates = [
    scientificName,
    profile?.scientificName ?? '',
    ...(profile?.synonyms ?? [])
  ]

  const unique = new Map<string, string>()

  for (const name of candidates) {
    const key = taxonomicKey(name)

    if (key && !unique.has(key)) {
      unique.set(key, name)
    }
  }

  return [...unique.values()]
}

export async function findTaxonomicProfile<T>(
  scientificName: string,
  lookup: (name: string) => Promise<T | null>,
  isUseful: (profile: T) => boolean = () => true
): Promise<T | null> {
  const original = await lookup(scientificName)

  if (original && isUseful(original)) {
    return original
  }

  const taxonomy = await getWcvpProfile(scientificName)
    .catch(() => null)

  if (!taxonomy) return original

  const candidates = taxonomicCandidates(
    scientificName,
    taxonomy
  )

  for (const candidate of candidates.slice(1)) {
    const result = await lookup(candidate)

    if (result && isUseful(result)) {
      return result
    }
  }

  return original
}

export function resolveTaxonomicNames(
  scientificName: string,
  profile: WcvpProfile | null,
  external: string[] = []
) {
  const candidates = taxonomicCandidates(
    scientificName,
    profile
  )

  const scientificNames = new Set(
    candidates.map(taxonomicKey)
  )

  const catalogNames = candidates.flatMap(
    name => resolvePlantNames(name).commonNames
  )

  return resolvePlantNames(
    profile?.scientificName ?? scientificName,
    [...catalogNames, ...external].filter(
      name => !scientificNames.has(taxonomicKey(name))
    )
  )
}

export function getWcvpSourceUrl(profile: WcvpProfile): string {
  if (!profile.powoId) {
    return 'https://doi.org/10.34885/egs6-cp24'
  }

  const identifier = profile.powoId.startsWith('urn:')
    ? profile.powoId
    : `urn:lsid:ipni.org:names:${profile.powoId}`

  return `https://powo.science.kew.org/taxon/${identifier}`
}

export async function getWcvpProfile(
  scientificName: string
): Promise<WcvpProfile | null> {
  const backend = await getBackendBotanicalProfile(
    scientificName
  ).catch(() => null)

  if (backend) {
    const taxon = backend.taxon

    return {
      id: taxon.id,
      scientificName: taxon.scientific_name,
      authors: taxon.authors,
      family: taxon.family,
      genus: taxon.genus,
      powoId: taxon.powo_id,
      lifeForm: taxon.life_form,
      climate: taxon.climate,
      geographicArea: taxon.geographic_area,
      synonyms: [...new Set(
        backend.synonyms.items.map(
          item => item.scientific_name
        )
      )]
    }
  }

  return getLocalWcvpProfile(scientificName)
}