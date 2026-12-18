import {
  requestInaturalist,
  resolveInaturalistTaxon
} from './inaturalistApi'

import type {
  PhenologyPhase,
  PhenologyProfile,
  PhenologyScope
} from '../types/phenology'

interface HistogramResponse {
  total_results: number
  results: {
    month_of_year?: Record<string, number>
  }
}

interface CacheEntry {
  expires: number
  request: Promise<PhenologyProfile | null>
}

const phases: Omit<PhenologyPhase, 'months'>[] = [
  {
    key: 'budding',
    label: 'Botões florais',
    termValueId: 15,
    color: 'var(--color-primary)'
  },
  {
    key: 'flowering',
    label: 'Floração',
    termValueId: 13,
    color: 'var(--color-accent)'
  },
  {
    key: 'fruiting',
    label: 'Frutificação',
    termValueId: 14,
    color: 'var(--color-terracotta)'
  }
]

const cache = new Map<string, CacheEntry>()

const BRAZIL_PLACE_ID = 6878

async function loadPhenology(
  scientificName: string,
  scope: PhenologyScope
): Promise<PhenologyProfile | null> {
  const taxon = await resolveInaturalistTaxon(scientificName)

  if (!taxon) return null

  const placeId = scope === 'brazil'
    ? BRAZIL_PLACE_ID
    : null

  const results = await Promise.all(
    phases.map(async phase => {
      const params: Record<string, string> = {
        taxon_id: String(taxon.id),
        quality_grade: 'research',
        term_id: '12',
        term_value_id: String(phase.termValueId),
        interval: 'month_of_year',
        date_field: 'observed'
      }

      if (placeId) {
        params.place_id = String(placeId)
      }

      const response = await requestInaturalist<HistogramResponse>(
        '/observations/histogram',
        params
      )

      const histogram = response.results?.month_of_year

      if (
        !histogram &&
        response.total_results !== 0
      ) {
        throw new Error('Resposta fenológica inválida.')
      }

      const months = Array.from({ length: 12 }, (_, index) => {
        const value = Number(histogram?.[String(index + 1)] ?? 0)

        return Number.isFinite(value) && value >= 0
          ? value
          : 0
      })

      return {
        ...phase,
        months
      }
    })
  )

  return {
    scientificName: taxon.name,
    taxonId: taxon.id,
    scope,
    placeId,
    phases: results,
    updatedAt: Date.now()
  }
}

export function getPhenologyProfile(
  scientificName: string,
  scope: PhenologyScope
): Promise<PhenologyProfile | null> {
  const key = `${scientificName.trim().toLowerCase()}:${scope}`

  const existing = cache.get(key)

  if (existing && existing.expires > Date.now()) {
    return existing.request
  }

  cache.delete(key)

  const pending = loadPhenology(
    scientificName,
    scope
  ).catch(error => {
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

export function getPhenologyObservationUrl(
  profile: PhenologyProfile,
  phase: PhenologyPhase,
  month: number
) {
  const params = new URLSearchParams({
    taxon_id: String(profile.taxonId),
    quality_grade: 'research',
    term_id: '12',
    term_value_id: String(phase.termValueId),
    month: String(month)
  })

  if (profile.placeId) {
    params.set('place_id', String(profile.placeId))
  }

  return `https://www.inaturalist.org/observations?${params}`
}