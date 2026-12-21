import { florenzaRequest } from './florenzaApi'
import { getBackendBotanicalProfile, resolveBackendTaxon } from './backendBotanicalApi'
import { findTaxonomicProfile } from './wcvpApi'
import type {
  EnvironmentalProfile,
  EnvironmentalRange,
} from '../types/environmental'

type EcoCropEntry = Record<string, string>

let catalogPromise: Promise<EcoCropEntry[]> | null = null

let aliasesPromise: Promise<Record<string, string>> | null = null

function loadAliases(): Promise<Record<string, string>> {
  if (!aliasesPromise) {
    aliasesPromise = fetch(
      `${import.meta.env.BASE_URL}data/ecocrop-aliases.json`
    )
      .then(response => {
        if (!response.ok) {
          throw new Error('Índice de sinônimos indisponível.')
        }

        return response.json() as Promise<Record<string, string>>
      })
      .catch(() => {
        aliasesPromise = null
        return {}
      })
  }

  return aliasesPromise
}

const translations: Record<string, string> = {
  'very bright': 'Luminosidade muito intensa',
  'clear skies': 'Céu aberto',
  'cloudy skies': 'Céu nublado',
  'light shade': 'Sombra leve',
  'medium shade': 'Sombra moderada',
  'heavy shade': 'Sombra intensa',
  'well (dry spells)': 'Boa drenagem',
  'poor (saturated)': 'Drenagem reduzida',
  'high': 'Alta',
  'moderate': 'Moderada',
  'low': 'Baixa',
  'heavy': 'Textura pesada',
  'medium': 'Textura média',
  'light': 'Textura leve',
  'organic': 'Solo orgânico',
  'annual': 'Anual',
  'biennial': 'Bienal',
  'perennial': 'Perene',
}

function loadCatalog(): Promise<EcoCropEntry[]> {
  if (!catalogPromise) {
    catalogPromise = fetch(
      `${import.meta.env.BASE_URL}data/ecocrop.json`,
    )
      .then(response => {
        if (!response.ok) {
          throw new Error('Não foi possível consultar a base ambiental.')
        }

        return response.json() as Promise<EcoCropEntry[]>
      })
      .catch(error => {
        catalogPromise = null
        throw error
      })
  }

  return catalogPromise
}

function number(value?: string): number | null {
  if (!value?.trim() || value.trim().toUpperCase() === 'NA') {
    return null
  }

  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : null
}

function range(
  minimum?: string,
  maximum?: string,
  lowerLimit = -Infinity,
  upperLimit = Infinity,
): EnvironmentalRange | null {
  const min = number(minimum)
  const max = number(maximum)

  if (
    min === null ||
    max === null ||
    min > max ||
    min < lowerLimit ||
    max > upperLimit
  ) {
    return null
  }

  return { min, max }
}

function translate(value?: string): string | null {
  if (!value?.trim()) return null

  const parts = value
    .split(',')
    .map(part => translations[part.trim().toLowerCase()])
    .filter((part): part is string => Boolean(part))

  return parts.length ? [...new Set(parts)].join(', ') : null
}

async function getExistingEnvironmentalProfile(
  scientificName: string,
): Promise<EnvironmentalProfile | null> {
  const backend = await getBackendBotanicalProfile(scientificName)
    .catch(() => null)

  let entry = backend?.environment?.original as EcoCropEntry | null | undefined

  if (backend && !entry) return null

  if (!entry || typeof entry.ScientificName !== 'string') {
    const catalog = await loadCatalog()
  const name = scientificName.trim().toLowerCase()

  let matches = catalog.filter(
    entry => entry.ScientificName?.trim().toLowerCase() === name,
  )

  if (!matches.length) {
    const aliases = await loadAliases()
    const sourceName = aliases[name]?.trim().toLowerCase()

    if (sourceName) {
      matches = catalog.filter(
        entry =>
          entry.ScientificName?.trim().toLowerCase() === sourceName,
      )
    }
  }

  if (matches.length !== 1) return null

  entry = matches[0]!
  }

  return entryProfile(entry, scientificName)
}

function entryProfile(entry: EcoCropEntry, scientificName: string): EnvironmentalProfile {
  const light = [
    translate(entry.LIOPMN),
    translate(entry.LIOPMX),
  ].filter((value): value is string => Boolean(value))

  const altitude = number(entry.ALTMX)

  return {
    scientificName,
    optimalTemperature: range(entry.TOPMN, entry.TOPMX, -80, 70),
    toleratedTemperature: range(entry.TMIN, entry.TMAX, -80, 70),
    optimalRainfall: range(entry.ROPMN, entry.ROPMX, 0, 20000),
    toleratedRainfall: range(entry.RMIN, entry.RMAX, 0, 20000),
    optimalPh: range(entry.PHOPMN, entry.PHOPMX, 0, 14),
    toleratedPh: range(entry.PHMIN, entry.PHMAX, 0, 14),
    maximumAltitude: altitude !== null && altitude >= 0 && altitude <= 9000
      ? altitude
      : null,
    light: light.length ? [...new Set(light)].join(' a ') : null,
    drainage: translate(entry.DRA),
    fertility: translate(entry.FER),
    soilTexture: translate(entry.TEXT),
    lifeCycle: translate(entry.LISPA),
    source: 'FAO EcoCrop',
    sourceUrl: 'https://github.com/OpenCLIM/ecocrop',
  }
}
export async function getEnvironmentalProfile(
  scientificName: string
): Promise<EnvironmentalProfile | null> {
  return findTaxonomicProfile(
    scientificName,
    getExistingEnvironmentalProfile,
    profile => [
      profile.optimalTemperature,
      profile.toleratedTemperature,
      profile.optimalRainfall,
      profile.toleratedRainfall,
      profile.optimalPh,
      profile.toleratedPh,
      profile.maximumAltitude,
      profile.light,
      profile.drainage,
      profile.fertility,
      profile.soilTexture,
      profile.lifeCycle
    ].some(value => value !== null && value !== undefined)
  )
}

export async function getRelatedEnvironmentalProfiles(scientificName: string): Promise<EnvironmentalProfile[]> {
  const id = await resolveBackendTaxon(scientificName)
  if (!id) return []
  const context = await florenzaRequest<{ related: { scientificName: string; environment: { original: unknown } | null }[] }>(`/botany/species/${encodeURIComponent(id)}/cultivation-context`)
  return context.related.flatMap(row => {
    const entry = row.environment?.original as EcoCropEntry | undefined
    return entry && typeof entry.ScientificName === 'string' ? [entryProfile(entry, row.scientificName)] : []
  })
}
