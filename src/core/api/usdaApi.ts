import { getBackendBotanicalProfile } from './backendBotanicalApi'
import { findTaxonomicProfile } from './wcvpApi'
import type { UsdaDatabase, UsdaProfile } from '../types/usda'
import { getFloraBrasilProfile } from './floraBrasilApi'

let databasePromise: Promise<UsdaDatabase> | undefined

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function getDatabase(): Promise<UsdaDatabase> {
  databasePromise ??= fetch(
    `${import.meta.env.BASE_URL}data/usda/profiles.json`
  )
    .then(response => {
      if (!response.ok) {
        throw new Error('Base USDA indisponível.')
      }

      return response.json() as Promise<UsdaDatabase>
    })
    .catch(error => {
      databasePromise = undefined
      throw error
    })

  return databasePromise
}

async function getExistingUsdaProfile(
  scientificName: string
): Promise<UsdaProfile | null> {
  const backend = await getBackendBotanicalProfile(scientificName)
    .catch(() => null)

  const profile = backend?.traits?.original as UsdaProfile | null | undefined

  if (profile && Object.keys(profile.traits ?? {}).length > 0) {
    return profile
  }

  if (backend) return null

  const database = await getDatabase()

  let id = database.index[normalize(scientificName)]

  if (!id) {
    const flora = await getFloraBrasilProfile(scientificName)
      .catch(() => null)

    if (flora) {
      id = database.index[normalize(flora.scientificName)]
    }
  }

  return id ? database.profiles[id] ?? null : null
}
export async function getUsdaProfile(
  scientificName: string
): Promise<UsdaProfile | null> {
  return findTaxonomicProfile(
    scientificName,
    getExistingUsdaProfile,
    profile => Object.keys(profile.traits ?? {}).length > 0
  )
}
